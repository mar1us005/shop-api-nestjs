import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ArrayMaxSize, ArrayMinSize, IsInt, IsOptional, Max, Min, ValidateNested } from 'class-validator';

export class LineDto {
  @IsInt() @Min(1)
  productId: number;

  @IsInt() @Min(1) @Max(1000)
  quantity: number;

  @ApiPropertyOptional({ description: 'prețul văzut de client, în bani; dacă s-a schimbat, cererea e refuzată' })
  @IsOptional() @IsInt() @Min(1)
  unitPriceBani?: number;
}

export class QuoteDto {
  @ValidateNested({ each: true }) @Type(() => LineDto) @ArrayMinSize(1) @ArrayMaxSize(50)
  items: LineDto[];
}
