// src/agent/agent.controller.ts
import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Inject,
  Post,
  Req,
} from "@nestjs/common";
import { Request } from "express";
import { AgentTurnDto } from "./agent.dto";
import { AgentService } from "./agent.service";

type AuthenticatedRequest = Request & {
  auth?: {
    userId?: string;
    tenantId?: string;
    role?: string;
  };
};

@Controller("api/agent")
export class AgentController {
  constructor(
    @Inject(AgentService) private readonly agentService: AgentService
  ) {}

  @Post("turn")
  @HttpCode(HttpStatus.OK)
  turn(@Body() dto: AgentTurnDto, @Req() req: AuthenticatedRequest) {
    return this.agentService.runTurn(dto, req.auth);
  }
}