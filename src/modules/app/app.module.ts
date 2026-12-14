import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
// Imported explicitly so Vercel's bundler includes it: TypeORM only loads 'pg' through a dynamic require.
import pg from 'pg';

// ___MODULE___
import { AuthModule } from '../auth/auth.module.js';
import { FileUploadModule } from '../file-upload/file-upload.module.js';
import { HouseModule } from '../house/house.module.js';
import { ReceiptModule } from '../receipt/receipt.module.js';
import { UserModule } from '../user/user.module.js';
import { ExpenseModule } from '../expense/expense.module.js';
import { RecurringExpenseModule } from '../recurring-expense/recurring-expense.module.js';
import { SettlementModule } from '../settlement/settlement.module.js';
import { BalanceModule } from '../balance/balance.module.js';
import { ActivityModule } from '../activity/activity.module.js';
import { ShoppingListModule } from '../shopping-list/shopping-list.module.js';
import { RecipeModule } from '../recipe/recipe.module.js';
import { NotificationModule } from '../notification/notification.module.js';
import { PushModule } from '../push/push.module.js';
import { GuestModule } from '../guest/guest.module.js';
import { HealthModule } from '../health/health.module.js';

// ___SERVICE___
import { AppService } from './app.service.js';

// ___CONTROLLER___
import { AppController } from './app.controller.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: `env/.env.${process.env.NODE_ENV ?? 'development'}`,
    }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const connectionString = config.get<string>('DATABASE_STRING');

        if (connectionString) {
          return {
            type: 'postgres',
            driver: pg,
            url: connectionString,
            ssl: { rejectUnauthorized: false },
            autoLoadEntities: true,
            synchronize: false,
          };
        }

        return {
          type: 'postgres',
          driver: pg,
          host: config.get<string>('DB_HOST'),
          port: config.get<number>('DB_PORT'),
          username: config.get<string>('DB_USER'),
          password: config.get<string>('DB_PASSWORD'),
          database: config.get<string>('DB_NAME'),
          autoLoadEntities: true,
          synchronize: false,
        };
      },
    }),
    UserModule,
    AuthModule,
    HouseModule,
    ReceiptModule,
    FileUploadModule,
    ExpenseModule,
    RecurringExpenseModule,
    SettlementModule,
    BalanceModule,
    ActivityModule,
    ShoppingListModule,
    RecipeModule,
    NotificationModule,
    PushModule,
    GuestModule,
    HealthModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
