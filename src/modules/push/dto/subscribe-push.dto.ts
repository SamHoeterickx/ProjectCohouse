import { Type } from 'class-transformer';
import { IsNotEmpty, IsString, IsUrl, MaxLength, ValidateNested } from 'class-validator';

class PushKeysDto {
    @IsString()
    @IsNotEmpty()
    @MaxLength(255)
    p256dh: string;

    @IsString()
    @IsNotEmpty()
    @MaxLength(255)
    auth: string;
}

export class SubscribePushDto {
    @IsUrl({ protocols: ['https'], require_protocol: true })
    @MaxLength(2048)
    endpoint: string;

    @ValidateNested()
    @Type(() => PushKeysDto)
    keys: PushKeysDto;
}
