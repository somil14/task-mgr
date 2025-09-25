// libs/data-access/src/lib/data-access.module.ts
import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';

@Module({
  imports: [
    MongooseModule.forRootAsync({
      useFactory: async () => {
        const uri = process.env.MONGO_URI!;
        const isCosmos =
          uri.includes('10255') || uri.toLowerCase().includes('cosmos');
        return {
          uri,
          user: isCosmos ? (process.env.COSMOS_USER || 'localhost') : undefined,
          pass: isCosmos ? process.env.COSMOS_PASSWORD : undefined,
          tls: isCosmos ? true : undefined,
          tlsAllowInvalidCertificates: isCosmos ? true : undefined,
          retryWrites: false,
        };
      },
    }),
  ],
  exports: [],
})
export class DataAccessModule {}
