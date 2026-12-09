import { Type } from 'class-transformer';
import { ArrayMaxSize, ArrayMinSize, IsIn, IsString, Length, Matches, ValidateNested } from 'class-validator';
import { LineDto } from '../cart/cart.dto';
import { ORDER_STATUSES, OrderStatus } from './order.entity';

export class CreateOrderDto {
  @IsString() @Length(2, 120)
  customerName: string;

  @Matches(/^(\+?373|0)\d{8}$/, { message: 'Telefon invalid (ex. 069123456 sau +37369123456).' })
  phone: string;

  @IsString() @Length(3, 300)
  delivery: string;

  @ValidateNested({ each: true }) @Type(() => LineDto) @ArrayMinSize(1) @ArrayMaxSize(50)
  items: LineDto[];
}

export class UpdateStatusDto {
  @IsIn(ORDER_STATUSES)
  status: OrderStatus;
}
