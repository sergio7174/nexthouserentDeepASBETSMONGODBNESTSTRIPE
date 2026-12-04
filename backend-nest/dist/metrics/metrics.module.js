"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.MetricsModule = void 0;
// src/metrics/metrics.module.ts
const common_1 = require("@nestjs/common");
const mongoose_1 = require("@nestjs/mongoose");
const booking_details_schema_1 = require("../schemas/booking-details.schema");
const house_schema_1 = require("../schemas/house.schema");
const user_schema_1 = require("../schemas/user.schema");
const metrics_controller_1 = require("./metrics.controller");
const metrics_service_1 = require("./metrics.service");
let MetricsModule = class MetricsModule {
};
exports.MetricsModule = MetricsModule;
exports.MetricsModule = MetricsModule = __decorate([
    (0, common_1.Module)({
        imports: [
            mongoose_1.MongooseModule.forFeature([
                { name: user_schema_1.User.name, schema: user_schema_1.UserSchema },
                { name: booking_details_schema_1.BookingDetails.name, schema: booking_details_schema_1.BookingDetailsSchema },
                { name: house_schema_1.House.name, schema: house_schema_1.HouseSchema },
            ]),
        ],
        controllers: [metrics_controller_1.MetricsController],
        providers: [metrics_service_1.MetricsService],
        exports: [metrics_service_1.MetricsService],
    })
], MetricsModule);
