"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
var AgentService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.AgentService = void 0;
// src/agent/agent.service.ts
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const mongoose_1 = require("@nestjs/mongoose");
const messages_1 = require("@langchain/core/messages");
const tools_1 = require("@langchain/core/tools");
const langgraph_1 = require("@langchain/langgraph");
const prebuilt_1 = require("@langchain/langgraph/prebuilt");
const openai_1 = require("@langchain/openai");
const mongoose_2 = require("mongoose");
const zod_1 = require("zod");
const booking_details_schema_1 = require("../schemas/booking-details.schema");
const house_schema_1 = require("../schemas/house.schema");
const user_schema_1 = require("../schemas/user.schema");
const MAX_MESSAGE_LENGTH = 2000;
const MAX_THREAD_ID_LENGTH = 120;
const AgentState = langgraph_1.Annotation.Root({
    messages: (0, langgraph_1.Annotation)({
        reducer: (left, right) => left.concat(right),
        default: () => [],
    }),
});
let AgentService = AgentService_1 = class AgentService {
    houseModel;
    bookingModel;
    userModel;
    configService;
    logger = new common_1.Logger(AgentService_1.name);
    graph;
    constructor(houseModel, bookingModel, userModel, configService) {
        this.houseModel = houseModel;
        this.bookingModel = bookingModel;
        this.userModel = userModel;
        this.configService = configService;
        const openRouterApiKey = this.configService.get("OPENROUTER_API_KEY") ||
            process.env.OPENROUTER_API_KEY;
        this.logger.log(`AgentService OpenRouter configuration check: configured=${Boolean(openRouterApiKey)}`);
        if (!openRouterApiKey) {
            throw new Error("OPENROUTER_API_KEY is required to initialize the rental agent.");
        }
        const listHousesTool = (0, tools_1.tool)(async ({ limit = 5 }) => {
            const houses = await this.houseModel
                .find()
                .select("houseCode city state RentPrice")
                .limit(limit)
                .lean();
            return JSON.stringify(houses);
        }, {
            name: "list_houses",
            description: "List available rental houses from MongoDB.",
            schema: zod_1.z.object({
                limit: zod_1.z.number().int().min(1).max(25).optional().default(5),
            }),
        });
        const createBookingTool = (0, tools_1.tool)(async (args, config) => {
            const effectiveTenantId = config?.configurable?.tenant_id ||
                args.tenant_id;
            const decision = (0, langgraph_1.interrupt)({
                action: "create_booking",
                args: {
                    ...args,
                    tenant_id: effectiveTenantId,
                },
            });
            const approved = decision === "approve" ||
                (typeof decision === "object" &&
                    decision !== null &&
                    decision.approved === true);
            if (!approved) {
                return JSON.stringify({
                    status: "rejected",
                    message: "Booking creation was rejected by the user; no database record was created.",
                });
            }
            const houseDoc = await this.findHouseByIdOrCode(args.house_id);
            if (!houseDoc) {
                return JSON.stringify({
                    status: "error",
                    message: `House not found for identifier "${args.house_id}".`,
                });
            }
            const checkIn = new Date(args.check_in_date);
            const checkOut = new Date(args.check_out_date);
            const hasValidDates = !Number.isNaN(checkIn.getTime()) && !Number.isNaN(checkOut.getTime());
            const rentalDays = hasValidDates
                ? Math.max(0, Math.round((checkOut.getTime() - checkIn.getTime()) / (1000 * 60 * 60 * 24)))
                : 0;
            const nightlyRate = Number(houseDoc.RentPrice ?? 0);
            const totalAmount = nightlyRate * Math.max(1, rentalDays);
            const tenantInfo = await this.resolveTenantInfo(effectiveTenantId);
            const bookingPayload = {
                ownerId: houseDoc.ownerId,
                ownerfullname: houseDoc.ownerfullname,
                owneremail: houseDoc.owneremail,
                ...(tenantInfo.tenantId ? { tenantId: tenantInfo.tenantId } : {}),
                ...(tenantInfo.tenantfullname
                    ? { tenantfullname: tenantInfo.tenantfullname }
                    : {}),
                ...(tenantInfo.tenantemail
                    ? { tenantemail: tenantInfo.tenantemail }
                    : {}),
                houseId: houseDoc._id,
                houseCode: houseDoc.houseCode,
                state: houseDoc.state,
                city: houseDoc.city,
                street: houseDoc.street,
                image: houseDoc.image,
                bookedAt: new Date(),
                ContractInitDay: hasValidDates ? checkIn : new Date(),
                leftdays: rentalDays,
                RentPrice: nightlyRate,
                initialAmountToPay: totalAmount,
                paymentStatus: "unpaid",
                notification: `Stay ${args.check_in_date} to ${args.check_out_date}`.slice(0, 100),
            };
            const booking = await this.bookingModel.create(bookingPayload);
            return JSON.stringify({
                status: "created",
                bookingId: String(booking._id),
                tenantId: booking.tenantId ? String(booking.tenantId) : null,
                houseCode: booking.houseCode,
                paymentStatus: booking.paymentStatus,
            });
        }, {
            name: "create_booking",
            description: "Create a house booking in MongoDB after human approval using a house ID or houseCode.",
            schema: zod_1.z.object({
                house_id: zod_1.z
                    .string()
                    .describe("House ObjectId or houseCode such as ARTPTO05"),
                tenant_id: zod_1.z
                    .string()
                    .optional()
                    .default("unknown")
                    .describe("Tenant User ObjectId if provided, otherwise 'unknown'"),
                check_in_date: zod_1.z
                    .string()
                    .describe("Check-in date in YYYY-MM-DD format"),
                check_out_date: zod_1.z
                    .string()
                    .describe("Check-out date in YYYY-MM-DD format"),
            }),
        });
        const tools = [listHousesTool, createBookingTool];
        const toolNode = new prebuilt_1.ToolNode(tools);
        const modelName = this.configService.get("OPENROUTER_MODEL") ||
            process.env.OPENROUTER_MODEL ||
            "meta-llama/llama-3.3-70b-instruct";
        const llm = new openai_1.ChatOpenAI({
            model: modelName,
            temperature: 0,
            maxTokens: 512,
            apiKey: openRouterApiKey,
            configuration: {
                baseURL: "https://openrouter.ai/api/v1",
            },
        }).bindTools(tools);
        const callModel = async (state) => {
            const systemPrompt = new messages_1.SystemMessage("You are a concise rental assistant. Use list_houses for lookups and create_booking when asked to book a house.");
            const response = await llm.invoke([systemPrompt, ...state.messages]);
            return { messages: [response] };
        };
        this.graph = new langgraph_1.StateGraph(AgentState)
            .addNode("agent", callModel)
            .addNode("tools", toolNode)
            .addEdge(langgraph_1.START, "agent")
            .addConditionalEdges("agent", prebuilt_1.toolsCondition, {
            tools: "tools",
            [langgraph_1.END]: langgraph_1.END,
        })
            .addEdge("tools", "agent")
            .compile({ checkpointer: new langgraph_1.MemorySaver() });
    }
    async findHouseByIdOrCode(houseIdentifier) {
        if ((0, mongoose_2.isValidObjectId)(houseIdentifier)) {
            const byId = await this.houseModel.findById(houseIdentifier).lean();
            if (byId)
                return byId;
        }
        return this.houseModel.findOne({ houseCode: houseIdentifier }).lean();
    }
    async resolveTenantInfo(rawTenantId) {
        if (rawTenantId && (0, mongoose_2.isValidObjectId)(rawTenantId)) {
            const userById = await this.userModel.findById(rawTenantId).lean();
            if (userById) {
                return {
                    tenantId: userById._id,
                    tenantfullname: userById
                        .fullName ||
                        userById.fullname ||
                        userById.name,
                    tenantemail: userById.email,
                };
            }
            return {
                tenantId: new mongoose_2.Types.ObjectId(rawTenantId),
                tenantfullname: undefined,
                tenantemail: undefined,
            };
        }
        const defaultTenantId = this.configService.get("DEFAULT_TENANT_ID")?.trim() ||
            process.env.DEFAULT_TENANT_ID?.trim();
        if (defaultTenantId && (0, mongoose_2.isValidObjectId)(defaultTenantId)) {
            const defaultUser = await this.userModel.findById(defaultTenantId).lean();
            return {
                tenantId: defaultUser
                    ? defaultUser._id
                    : new mongoose_2.Types.ObjectId(defaultTenantId),
                tenantfullname: defaultUser?.fullName ||
                    defaultUser
                        ?.fullname ||
                    defaultUser?.name,
                tenantemail: defaultUser?.email,
            };
        }
        const fallbackUser = await this.userModel.findOne().lean();
        if (fallbackUser) {
            return {
                tenantId: fallbackUser._id,
                tenantfullname: fallbackUser.fullName ||
                    fallbackUser.fullname ||
                    fallbackUser.name,
                tenantemail: fallbackUser.email,
            };
        }
        return {
            tenantId: undefined,
            tenantfullname: undefined,
            tenantemail: undefined,
        };
    }
    validatePayload(dto) {
        const { thread_id, message, decision, tenant_id } = dto;
        if (typeof thread_id !== "string" || thread_id.trim().length === 0) {
            throw new common_1.BadRequestException({ message: "thread_id is required" });
        }
        if (thread_id.trim().length > MAX_THREAD_ID_LENGTH) {
            throw new common_1.BadRequestException({
                message: `thread_id exceeds ${MAX_THREAD_ID_LENGTH} character limit`,
            });
        }
        if (message !== undefined && typeof message !== "string") {
            throw new common_1.BadRequestException({ message: "message must be a string" });
        }
        if (typeof message === "string" && message.length > MAX_MESSAGE_LENGTH) {
            throw new common_1.BadRequestException({
                message: `message exceeds ${MAX_MESSAGE_LENGTH} character limit`,
            });
        }
        if (decision === undefined &&
            (typeof message !== "string" || message.trim().length === 0)) {
            throw new common_1.BadRequestException({
                message: "message is required when decision is not provided",
            });
        }
        if (tenant_id !== undefined && typeof tenant_id !== "string") {
            throw new common_1.BadRequestException({ message: "tenant_id must be a string" });
        }
        if (decision !== undefined) {
            const isValidStringDecision = typeof decision === "string" && ["approve", "reject"].includes(decision);
            const isValidObjectDecision = typeof decision === "object" &&
                decision !== null &&
                !Array.isArray(decision) &&
                typeof decision.approved === "boolean";
            if (!isValidStringDecision && !isValidObjectDecision) {
                throw new common_1.BadRequestException({
                    message: 'Invalid decision payload. Expected "approve", "reject", or { approved: boolean }.',
                });
            }
        }
    }
    async runTurn(dto, authContext) {
        this.validatePayload(dto);
        let scopedThreadIdForError;
        try {
            const { thread_id, message, decision, tenant_id } = dto;
            let verifiedTenantId = authContext?.tenantId?.trim() || tenant_id?.trim();
            if (!verifiedTenantId) {
                const resolved = await this.resolveTenantInfo();
                verifiedTenantId = resolved.tenantId
                    ? String(resolved.tenantId)
                    : undefined;
            }
            if (!verifiedTenantId) {
                throw new common_1.UnauthorizedException({
                    message: "Authenticated tenant context required",
                });
            }
            const rawThreadId = thread_id.trim();
            const scopedThreadId = rawThreadId.startsWith(`${verifiedTenantId}::`)
                ? rawThreadId
                : `${verifiedTenantId}::${rawThreadId}`;
            scopedThreadIdForError = scopedThreadId;
            const config = {
                configurable: {
                    thread_id: scopedThreadId,
                    tenant_id: verifiedTenantId,
                },
                metadata: {
                    tenant_id: verifiedTenantId,
                    raw_thread_id: rawThreadId,
                    scoped_thread_id: scopedThreadId,
                    is_resume: decision !== undefined,
                },
            };
            if (decision !== undefined) {
                const snapshot = await this.graph.getState(config);
                const checkpointTenantId = snapshot?.configurable?.tenant_id;
                if (!snapshot?.tasks || snapshot.tasks.length === 0) {
                    throw new common_1.BadRequestException({
                        message: "No interrupted workflow found for this thread to resume",
                    });
                }
                if (checkpointTenantId && checkpointTenantId !== verifiedTenantId) {
                    throw new common_1.ForbiddenException({
                        message: "Forbidden: thread belongs to another tenant",
                    });
                }
            }
            const trimmedMessage = typeof message === "string" ? message.trim() : "";
            const result = decision !== undefined
                ? await this.graph.invoke(new langgraph_1.Command({ resume: decision }), config)
                : await this.graph.invoke({ messages: [new messages_1.HumanMessage(trimmedMessage)] }, config);
            let createdBookingId = null;
            let createdTenantId = null;
            for (let i = result.messages.length - 1; i >= 0; i--) {
                const msg = result.messages[i];
                if (msg instanceof messages_1.ToolMessage && typeof msg.content === "string") {
                    try {
                        const parsed = JSON.parse(msg.content);
                        if (parsed?.status === "created" && parsed?.bookingId) {
                            createdBookingId = String(parsed.bookingId);
                            createdTenantId = parsed.tenantId
                                ? String(parsed.tenantId)
                                : null;
                            break;
                        }
                    }
                    catch {
                        // Ignore non-JSON tool messages
                    }
                }
            }
            const rawInterrupts = result.__interrupt__;
            if (Array.isArray(rawInterrupts) && rawInterrupts.length > 0) {
                return {
                    thread_id: scopedThreadId,
                    status: "interrupted",
                    interrupts: rawInterrupts.map((item) => item.value),
                    reply: "",
                };
            }
            const lastMsg = result.messages[result.messages.length - 1];
            const reply = lastMsg &&
                typeof lastMsg.content === "string" &&
                lastMsg._getType?.() === "ai"
                ? lastMsg.content
                : typeof lastMsg?.content === "string"
                    ? lastMsg.content
                    : "";
            return {
                thread_id: scopedThreadId,
                status: "completed",
                interrupts: [],
                reply,
                ...(createdBookingId ? { booking_id: createdBookingId } : {}),
                ...(createdTenantId ? { tenant_id: createdTenantId } : {}),
            };
        }
        catch (err) {
            if (err instanceof common_1.HttpException) {
                throw err;
            }
            this.logger.error(`Failed to process agent turn for thread=${scopedThreadIdForError ?? "unknown"}`, err);
            throw new common_1.InternalServerErrorException({
                message: "Failed to process agent turn",
            });
        }
    }
};
exports.AgentService = AgentService;
exports.AgentService = AgentService = AgentService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, mongoose_1.InjectModel)(house_schema_1.House.name)),
    __param(1, (0, mongoose_1.InjectModel)(booking_details_schema_1.BookingDetails.name)),
    __param(2, (0, mongoose_1.InjectModel)(user_schema_1.User.name)),
    __param(3, (0, common_1.Inject)(config_1.ConfigService)),
    __metadata("design:paramtypes", [mongoose_2.Model, mongoose_2.Model, mongoose_2.Model, config_1.ConfigService])
], AgentService);
