// src/bookings/bookings.controller.ts
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Param,
  Post,
  Put,
  UploadedFile,
  UseInterceptors,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import * as fs from "fs";
import { diskStorage } from "multer";
import { extname, join } from "path";
import {
  CreateBookingDto,
  CreateMaintReqDto,
  MarkBookingPaidDto,
  UpdateBookingDto,
  UpdateBookingHouseCheckedDto,
  UpdateMaintReqDto,
} from "./bookings.dto";
import { BookingsService } from "./bookings.service";

const UPLOAD_DIR = "uploads";

const bookingUploadStorage = diskStorage({
  destination: (_req, _file, cb) => {
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
    cb(null, UPLOAD_DIR);
  },
  filename: (_req, file, cb) => {
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `house-${uniqueSuffix}${extname(file.originalname)}`);
  },
});

function toRelativeUploadPath(file?: Express.Multer.File): string | undefined {
  if (!file?.filename) {
    return undefined;
  }
  return join(UPLOAD_DIR, file.filename);
}

@Controller("api/booking")
export class BookingsController {
  constructor(
    @Inject(BookingsService) private readonly bookingsService: BookingsService
  ) {}

  @Post("createbooking")
  @HttpCode(HttpStatus.OK)
  createBooking(@Body() dto: CreateBookingDto) {
    return this.bookingsService.createBooking(dto);
  }

  @Get("listAllBookingsByTenantId/:tenantId")
  @HttpCode(HttpStatus.OK)
  listAllBookingsByTenantId(@Param("tenantId") tenantId: string) {
    return this.bookingsService.listAllBookingsByTenantId(tenantId);
  }

  @Get("listAllBookingsByOwnerId/:ownerId")
  @HttpCode(HttpStatus.OK)
  listAllBookingsByOwnerId(@Param("ownerId") ownerId: string) {
    return this.bookingsService.listAllBookingsByOwnerId(ownerId);
  }

  @Get("listAllBookingsDocuments")
  @HttpCode(HttpStatus.OK)
  listAllBookingsDocuments() {
    return this.bookingsService.listAllBookings();
  }

  @Delete("delete-Booking/:id")
  @HttpCode(HttpStatus.OK)
  deleteBooking(@Param("id") id: string) {
    return this.bookingsService.deleteBooking(id);
  }

  @Put("update-Booking/:id")
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(FileInterceptor("image", { storage: bookingUploadStorage }))
  updateBooking(
    @Param("id") id: string,
    @Body() dto: UpdateBookingDto,
    @UploadedFile() file?: Express.Multer.File
  ) {
    return this.bookingsService.updateBooking(
      id,
      dto,
      toRelativeUploadPath(file)
    );
  }

  @Put("confirm-payment")
  @HttpCode(HttpStatus.OK)
  confirmPayment(@Body() dto: MarkBookingPaidDto) {
    return this.bookingsService.markBookingAsPaid(dto);
  }

  @Get("get-single-Booking/:id")
  @HttpCode(HttpStatus.OK)
  getSingleBooking(@Param("id") id: string) {
    return this.bookingsService.getSingleBooking(id);
  }

  @Put("updateBookinghousechecked/:id")
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(FileInterceptor("image", { storage: bookingUploadStorage }))
  updateBookingHouseChecked(
    @Param("id") id: string,
    @Body() dto: UpdateBookingHouseCheckedDto
  ) {
    return this.bookingsService.updateBookingHouseChecked(id, dto);
  }

  @Put("bookinghousecreatemaintreq/:id")
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(FileInterceptor("image", { storage: bookingUploadStorage }))
  createMaintenanceRequest(
    @Param("id") id: string,
    @Body() dto: CreateMaintReqDto
  ) {
    return this.bookingsService.createMaintenanceRequest(id, dto);
  }

  @Put("bookingupdatemaintreq/:id")
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(FileInterceptor("image", { storage: bookingUploadStorage }))
  updateMaintenanceRequest(
    @Param("id") id: string,
    @Body() dto: UpdateMaintReqDto
  ) {
    return this.bookingsService.updateMaintenanceRequest(id, dto);
  }
}