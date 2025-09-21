import { Test, TestingModule } from '@nestjs/testing';
import { AppController } from './app.controller';
import { AppService } from './app.service';

describe('AppController', () => {
  let appController: AppController;

  beforeEach(async () => {
    const app: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
      providers: [AppService],
    }).compile();

    appController = app.get<AppController>(AppController);
  });

  describe('root', () => {
    it('should return "Hello World!" with instance info', () => {
      const result = appController.getHello();
      expect(result).toMatch(
        /^Hello World! - Instance: (backend-\w+|backend-unknown)$/,
      );
    });
  });
});
