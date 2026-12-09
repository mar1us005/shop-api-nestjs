import { ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsBoolean, IsIn, IsInt, IsOptional, IsString, Length, Max, Min } from 'class-validator';

export class ListProductsQuery {
  @ApiPropertyOptional({ description: 'caută în denumire (parte din cuvânt)' })
  @IsOptional() @IsString() @Length(2, 80)
  search?: string;

  @ApiPropertyOptional()
  @IsOptional() @IsString() @Length(1, 60)
  category?: string;

  @ApiPropertyOptional({ description: 'preț minim, în bani' })
  @IsOptional() @Type(() => Number) @IsInt() @Min(0)
  minPrice?: number;

  @ApiPropertyOptional({ description: 'preț maxim, în bani' })
  @IsOptional() @Type(() => Number) @IsInt() @Min(0)
  maxPrice?: number;

  @ApiPropertyOptional()
  @IsOptional() @Type(() => Boolean) @IsBoolean()
  inStock?: boolean;

  @ApiPropertyOptional({ enum: ['price_asc', 'price_desc', 'name', 'newest'] })
  @IsOptional() @IsIn(['price_asc', 'price_desc', 'name', 'newest'])
  sort?: 'price_asc' | 'price_desc' | 'name' | 'newest';

  @ApiPropertyOptional({ default: 1 })
  @IsOptional() @Type(() => Number) @IsInt() @Min(1)
  page = 1;

  @ApiPropertyOptional({ default: 20, maximum: 100 })
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100)
  limit = 20;
}

export class CreateProductDto {
  @IsString() @Length(2, 40)
  sku: string;

  @IsString() @Length(2, 200)
  name: string;

  @IsString() @Length(2, 60)
  category: string;

  @IsOptional() @IsString() @Length(0, 2000)
  description?: string;

  @IsInt() @Min(1)
  priceBani: number;

  @IsInt() @Min(0)
  stock: number;

  @IsOptional() @IsBoolean()
  active?: boolean;
}

export class UpdateProductDto extends PartialType(CreateProductDto) {}
