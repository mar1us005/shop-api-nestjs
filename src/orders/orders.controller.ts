import {
  Body, Controller, Get, Headers, HttpCode, Param, ParseUUIDPipe, Patch, Post, Query, Res, UseGuards,
} from '@nestjs/common';
import { ApiHeader, ApiQuery, ApiSecurity, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { ApiKeyGuard } from '../common/api-key.guard';
import { CreateOrderDto, UpdateStatusDto } from './order.dto';
import { ORDER_STATUSES, OrderStatus } from './order.entity';
import { OrdersService } from './orders.service';

@ApiTags('comenzi')
@Controller('orders')
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  @Post()
  @HttpCode(201)
  @ApiHeader({ name: 'Idempotency-Key', required: false, description: 'aceeași cheie = aceeași comandă, fără dubluri' })
  async create(@Body() dto: CreateOrderDto, @Headers('idempotency-key') key: string | undefined,
               @Res({ passthrough: true }) res: Response) {
    const { order, replayed } = await this.orders.create(dto, key?.slice(0, 80) || undefined);
    if (replayed) res.status(200).setHeader('Idempotent-Replayed', 'true');
    return order;
  }

  @Get()
  @UseGuards(ApiKeyGuard)
  @ApiSecurity('api-key')
  @ApiQuery({ name: 'status', enum: ORDER_STATUSES, required: false })
  list(@Query('status') status?: OrderStatus) {
    return this.orders.list(ORDER_STATUSES.includes(status as OrderStatus) ? status : undefined);
  }

  @Get(':id')
  @UseGuards(ApiKeyGuard)
  @ApiSecurity('api-key')
  get(@Param('id', ParseUUIDPipe) id: string) {
    return this.orders.get(id);
  }

  @Patch(':id/status')
  @UseGuards(ApiKeyGuard)
  @ApiSecurity('api-key')
  setStatus(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateStatusDto) {
    return this.orders.setStatus(id, dto.status);
  }
}
