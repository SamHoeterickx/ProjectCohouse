import { IsString, IsNotEmpty, MaxLength } from 'class-validator';

export class UnsubscribePushDto {
    @IsString()
    @IsNotEmpty()
    @MaxLength(2048)
    endpoint: string;
}
