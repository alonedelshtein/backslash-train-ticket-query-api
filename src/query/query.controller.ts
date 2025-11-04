/* eslint-disable @typescript-eslint/require-await */
import { Body, Controller, Post } from '@nestjs/common';
import { QueryService } from './query.service';
import { QueryDto } from './query.dto';

@Controller('query')
export class QueryController {
  constructor(private readonly queryService: QueryService) {}

  @Post()
  async run(@Body() dto: QueryDto) {
    return this.queryService.runQuery({
      filters: dto.filters,
      options: dto.options,
    });
  }
}
