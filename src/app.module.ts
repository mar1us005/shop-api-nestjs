import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CartController } from './cart/cart.controller';
import { dataSourceOptions } from './data-source';
import { HealthController } from './health.controller';
import { Order, OrderItem } from './orders/order.entity';
import { OrdersController } from './orders/orders.controller';
import { OrdersService } from './orders/orders.service';
import { Product } from './products/product.entity';
import { ProductsModule } from './products/products.module';

@Module({
  imports: [
    TypeOrmModule.forRootAsync({ useFactory: () => dataSourceOptions() }),
    TypeOrmModule.forFeature([Product, Order, OrderItem]),
    ProductsModule,
  ],
  controllers: [CartController, OrdersController, HealthController],
  providers: [OrdersService],
})
export class AppModule {}
