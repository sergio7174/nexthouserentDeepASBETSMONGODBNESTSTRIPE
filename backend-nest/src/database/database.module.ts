// src/database/database.module.ts
import { Module } from "@nestjs/common";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { MongooseModule } from "@nestjs/mongoose";

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    MongooseModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        uri:
          configService.get<string>("MONGODB_URI") ||
          process.env.MONGODB_URI ||
          "mongodb://127.0.0.1:27017/rentahouse01",
      }),
    }),
  ],
  exports: [MongooseModule],
})
export class DatabaseModule {}