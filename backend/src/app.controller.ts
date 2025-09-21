import { Controller, Get } from '@nestjs/common';
import { AppService } from './app.service';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  getHello(): string {
    const instanceId = process.env.INSTANCE_ID || 'backend-unknown';
    console.log(`[${instanceId}] Health check request received`);
    return `${this.appService.getHello()} - Instance: ${instanceId}`;
  }
}
