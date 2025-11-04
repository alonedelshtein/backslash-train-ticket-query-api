/* eslint-disable @typescript-eslint/no-unsafe-call */
import { IsOptional, IsBoolean, IsInt, Min, Max } from 'class-validator';

export class FiltersDto {
  @IsOptional()
  @IsBoolean()
  startPublic?: boolean;

  @IsOptional()
  @IsBoolean()
  endInSink?: boolean;

  @IsOptional()
  @IsBoolean()
  hasVulnerability?: boolean;
}

export class OptionsDto {
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(20)
  maxDepth?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(5000)
  limit?: number;
}

export class QueryDto {
  @IsOptional()
  filters?: FiltersDto;

  @IsOptional()
  options?: OptionsDto;
}
