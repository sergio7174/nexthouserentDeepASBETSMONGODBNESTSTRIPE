// src/agent/agent.service.ts
import {
  BadRequestException,
  ForbiddenException,
  HttpException,
  Inject,
  Injectable,
  InternalServerErrorException,
  Logger,
  UnauthorizedException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { InjectModel } from "@nestjs/mongoose";
import { HumanMessage, SystemMessage, ToolMessage } from "@langchain/core/messages";
import { tool } from "@langchain/core/tools";
import {
  Annotation,
  Command,
  END,
  interrupt,
  MemorySaver,
  START,
  StateGraph,
} from "@langchain/langgraph";
import { ToolNode, toolsCondition } from "@langchain/langgraph/prebuilt";
import { ChatOpenAI } from "@langchain/openai";
import { isValidObjectId, Model, Types } from "mongoose";
import { z } from "zod";
import {
  BookingDetails,
  BookingDetailsDocument,
} from "../schemas/booking-details.schema";
import { House, HouseDocument } from "../schemas/house.schema";
import { User, UserDocument } from "../schemas/user.schema";
import { AgentTurnDto } from "./agent.dto";

const MAX_MESSAGE_LENGTH = 2000;
const MAX_THREAD_ID_LENGTH = 120;

const AgentState = Annotation.Root({
  messages: Annotation<Array<HumanMessage | SystemMessage | ToolMessage | any>>({
    reducer: (left, right) => left.concat(right),
    default: () => [],
  }),
});

@Injectable()
export class AgentService {
  private readonly logger = new Logger(AgentService.name);
  private readonly graph: any;

  constructor(
    @InjectModel(House.name) private readonly houseModel: Model<HouseDocument>,
    @InjectModel(BookingDetails.name)
    private readonly bookingModel: Model<BookingDetailsDocument>,
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    @Inject(ConfigService) private readonly configService: ConfigService
  ) {
    const openRouterApiKey =
      this.configService.get<string>("OPENROUTER_API_KEY") ||
      process.env.OPENROUTER_API_KEY;

    this.logger.log(
      `AgentService OpenRouter configuration check: configured=${Boolean(openRouterApiKey)}`
    );

    if (!openRouterApiKey) {
      throw new Error(
        "OPENROUTER_API_KEY is required to initialize the rental agent."
      );
    }

    const listHousesTool = tool(
      async ({ limit = 5 }) => {
        const houses = await this.houseModel
          .find()
          .select("houseCode city state RentPrice")
          .limit(limit)
          .lean();
        return JSON.stringify(houses);
      },
      {
        name: "list_houses",
        description: "List available rental houses from MongoDB.",
        schema: z.object({
          limit: z.number().int().min(1).max(25).optional().default(5),
        }),
      }
    );

    const createBookingTool = tool(
      async (args, config) => {
        const effectiveTenantId =
          (config?.configurable?.tenant_id as string | undefined) ||
          args.tenant_id;

        const decision = interrupt({
          action: "create_booking",
          args: {
            ...args,
            tenant_id: effectiveTenantId,
          },
        });

        const approved =
          decision === "approve" ||
          (typeof decision === "object" &&
            decision !== null &&
            (decision as { approved?: boolean }).approved === true);

        if (!approved) {
          return JSON.stringify({
            status: "rejected",
            message:
              "Booking creation was rejected by the user; no database record was created.",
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
        const hasValidDates =
          !Number.isNaN(checkIn.getTime()) && !Number.isNaN(checkOut.getTime());

        const rentalDays = hasValidDates
          ? Math.max(
              0,
              Math.round(
                (checkOut.getTime() - checkIn.getTime()) / (1000 * 60 * 60 * 24)
              )
            )
          : 0;

        const nightlyRate = Number(
          (houseDoc as { RentPrice?: number }).RentPrice ?? 0
        );
        const totalAmount = nightlyRate * Math.max(1, rentalDays);
        const tenantInfo = await this.resolveTenantInfo(effectiveTenantId);

        const bookingPayload: Record<string, unknown> = {
          ownerId: (houseDoc as { ownerId?: unknown }).ownerId,
          ownerfullname: (houseDoc as { ownerfullname?: string }).ownerfullname,
          owneremail: (houseDoc as { owneremail?: string }).owneremail,
          ...(tenantInfo.tenantId ? { tenantId: tenantInfo.tenantId } : {}),
          ...(tenantInfo.tenantfullname
            ? { tenantfullname: tenantInfo.tenantfullname }
            : {}),
          ...(tenantInfo.tenantemail
            ? { tenantemail: tenantInfo.tenantemail }
            : {}),
          houseId: (houseDoc as { _id?: unknown })._id,
          houseCode: (houseDoc as { houseCode?: string }).houseCode,
          state: (houseDoc as { state?: string }).state,
          city: (houseDoc as { city?: string }).city,
          street: (houseDoc as { street?: string }).street,
          image: (houseDoc as { image?: string }).image,
          bookedAt: new Date(),
          ContractInitDay: hasValidDates ? checkIn : new Date(),
          leftdays: rentalDays,
          RentPrice: nightlyRate,
          initialAmountToPay: totalAmount,
          paymentStatus: "unpaid",
          notification:
            `Stay ${args.check_in_date} to ${args.check_out_date}`.slice(0, 100),
        };

        const booking = await this.bookingModel.create(bookingPayload);

        return JSON.stringify({
          status: "created",
          bookingId: String(booking._id),
          tenantId: booking.tenantId ? String(booking.tenantId) : null,
          houseCode: booking.houseCode,
          paymentStatus: booking.paymentStatus,
        });
      },
      {
        name: "create_booking",
        description:
          "Create a house booking in MongoDB after human approval using a house ID or houseCode.",
        schema: z.object({
          house_id: z
            .string()
            .describe("House ObjectId or houseCode such as ARTPTO05"),
          tenant_id: z
            .string()
            .optional()
            .default("unknown")
            .describe("Tenant User ObjectId if provided, otherwise 'unknown'"),
          check_in_date: z
            .string()
            .describe("Check-in date in YYYY-MM-DD format"),
          check_out_date: z
            .string()
            .describe("Check-out date in YYYY-MM-DD format"),
        }),
      }
    );

    const tools = [listHousesTool, createBookingTool];
    const toolNode = new ToolNode(tools);

    const modelName =
      this.configService.get<string>("OPENROUTER_MODEL") ||
      process.env.OPENROUTER_MODEL ||
      "meta-llama/llama-3.3-70b-instruct";

    const llm = new ChatOpenAI({
      model: modelName,
      temperature: 0,
      maxTokens: 512,
      apiKey: openRouterApiKey,
      configuration: {
        baseURL: "https://openrouter.ai/api/v1",
      },
    }).bindTools(tools);

    const callModel = async (state: typeof AgentState.State) => {
      const systemPrompt = new SystemMessage(
        "You are a concise rental assistant. Use list_houses for lookups and create_booking when asked to book a house."
      );
      const response = await llm.invoke([systemPrompt, ...state.messages]);
      return { messages: [response] };
    };

    this.graph = new StateGraph(AgentState)
      .addNode("agent", callModel)
      .addNode("tools", toolNode)
      .addEdge(START, "agent")
      .addConditionalEdges("agent", toolsCondition, {
        tools: "tools",
        [END]: END,
      })
      .addEdge("tools", "agent")
      .compile({ checkpointer: new MemorySaver() });
  }

  private async findHouseByIdOrCode(houseIdentifier: string) {
    if (isValidObjectId(houseIdentifier)) {
      const byId = await this.houseModel.findById(houseIdentifier).lean();
      if (byId) return byId;
    }
    return this.houseModel.findOne({ houseCode: houseIdentifier }).lean();
  }

  private async resolveTenantInfo(rawTenantId?: string) {
    if (rawTenantId && isValidObjectId(rawTenantId)) {
      const userById = await this.userModel.findById(rawTenantId).lean();
      if (userById) {
        return {
          tenantId: (userById as { _id: unknown })._id,
          tenantfullname:
            (userById as { fullName?: string; fullname?: string; name?: string })
              .fullName ||
            (userById as { fullname?: string; name?: string }).fullname ||
            (userById as { name?: string }).name,
          tenantemail: (userById as { email?: string }).email,
        };
      }
      return {
        tenantId: new Types.ObjectId(rawTenantId),
        tenantfullname: undefined,
        tenantemail: undefined,
      };
    }

    const defaultTenantId =
      this.configService.get<string>("DEFAULT_TENANT_ID")?.trim() ||
      process.env.DEFAULT_TENANT_ID?.trim();
    if (defaultTenantId && isValidObjectId(defaultTenantId)) {
      const defaultUser = await this.userModel.findById(defaultTenantId).lean();
      return {
        tenantId: defaultUser
          ? (defaultUser as { _id: unknown })._id
          : new Types.ObjectId(defaultTenantId),
        tenantfullname:
          (
            defaultUser as {
              fullName?: string;
              fullname?: string;
              name?: string;
            } | null
          )?.fullName ||
          (defaultUser as { fullname?: string; name?: string } | null)
            ?.fullname ||
          (defaultUser as { name?: string } | null)?.name,
        tenantemail: (defaultUser as { email?: string } | null)?.email,
      };
    }

    const fallbackUser = await this.userModel.findOne().lean();
    if (fallbackUser) {
      return {
        tenantId: (fallbackUser as { _id: unknown })._id,
        tenantfullname:
          (
            fallbackUser as {
              fullName?: string;
              fullname?: string;
              name?: string;
            }
          ).fullName ||
          (fallbackUser as { fullname?: string; name?: string }).fullname ||
          (fallbackUser as { name?: string }).name,
        tenantemail: (fallbackUser as { email?: string }).email,
      };
    }

    return {
      tenantId: undefined,
      tenantfullname: undefined,
      tenantemail: undefined,
    };
  }

  private validatePayload(dto: AgentTurnDto) {
    const { thread_id, message, decision, tenant_id } = dto;

    if (typeof thread_id !== "string" || thread_id.trim().length === 0) {
      throw new BadRequestException({ message: "thread_id is required" });
    }

    if (thread_id.trim().length > MAX_THREAD_ID_LENGTH) {
      throw new BadRequestException({
        message: `thread_id exceeds ${MAX_THREAD_ID_LENGTH} character limit`,
      });
    }

    if (message !== undefined && typeof message !== "string") {
      throw new BadRequestException({ message: "message must be a string" });
    }

    if (typeof message === "string" && message.length > MAX_MESSAGE_LENGTH) {
      throw new BadRequestException({
        message: `message exceeds ${MAX_MESSAGE_LENGTH} character limit`,
      });
    }

    if (
      decision === undefined &&
      (typeof message !== "string" || message.trim().length === 0)
    ) {
      throw new BadRequestException({
        message: "message is required when decision is not provided",
      });
    }

    if (tenant_id !== undefined && typeof tenant_id !== "string") {
      throw new BadRequestException({ message: "tenant_id must be a string" });
    }

    if (decision !== undefined) {
      const isValidStringDecision =
        typeof decision === "string" && ["approve", "reject"].includes(decision);
      const isValidObjectDecision =
        typeof decision === "object" &&
        decision !== null &&
        !Array.isArray(decision) &&
        typeof (decision as { approved?: unknown }).approved === "boolean";

      if (!isValidStringDecision && !isValidObjectDecision) {
        throw new BadRequestException({
          message:
            'Invalid decision payload. Expected "approve", "reject", or { approved: boolean }.',
        });
      }
    }
  }

  async runTurn(
    dto: AgentTurnDto,
    authContext?: { userId?: string; tenantId?: string; role?: string }
  ) {
    this.validatePayload(dto);

    let scopedThreadIdForError: string | undefined;

    try {
      const { thread_id, message, decision, tenant_id } = dto;

      let verifiedTenantId =
        authContext?.tenantId?.trim() || tenant_id?.trim();
      if (!verifiedTenantId) {
        const resolved = await this.resolveTenantInfo();
        verifiedTenantId = resolved.tenantId
          ? String(resolved.tenantId)
          : undefined;
      }

      if (!verifiedTenantId) {
        throw new UnauthorizedException({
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
        const snapshot: any = await this.graph.getState(config);
        const checkpointTenantId = (
          snapshot?.configurable as { tenant_id?: string } | undefined
        )?.tenant_id;

        if (!snapshot?.tasks || snapshot.tasks.length === 0) {
          throw new BadRequestException({
            message: "No interrupted workflow found for this thread to resume",
          });
        }

        if (checkpointTenantId && checkpointTenantId !== verifiedTenantId) {
          throw new ForbiddenException({
            message: "Forbidden: thread belongs to another tenant",
          });
        }
      }

      const trimmedMessage = typeof message === "string" ? message.trim() : "";

      const result =
        decision !== undefined
          ? await this.graph.invoke(new Command({ resume: decision }), config)
          : await this.graph.invoke(
              { messages: [new HumanMessage(trimmedMessage)] },
              config
            );

      let createdBookingId: string | null = null;
      let createdTenantId: string | null = null;

      for (let i = result.messages.length - 1; i >= 0; i--) {
        const msg = result.messages[i];
        if (msg instanceof ToolMessage && typeof msg.content === "string") {
          try {
            const parsed = JSON.parse(msg.content);
            if (parsed?.status === "created" && parsed?.bookingId) {
              createdBookingId = String(parsed.bookingId);
              createdTenantId = parsed.tenantId
                ? String(parsed.tenantId)
                : null;
              break;
            }
          } catch {
            // Ignore non-JSON tool messages
          }
        }
      }

      const rawInterrupts = (result as any).__interrupt__;
      if (Array.isArray(rawInterrupts) && rawInterrupts.length > 0) {
        return {
          thread_id: scopedThreadId,
          status: "interrupted",
          interrupts: rawInterrupts.map((item: any) => item.value),
          reply: "",
        };
      }

      const lastMsg = result.messages[result.messages.length - 1];
      const reply =
        lastMsg &&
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
    } catch (err: unknown) {
      if (err instanceof HttpException) {
        throw err;
      }
      this.logger.error(
        `Failed to process agent turn for thread=${scopedThreadIdForError ?? "unknown"}`,
        err
      );
      throw new InternalServerErrorException({
        message: "Failed to process agent turn",
      });
    }
  }
}