import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class CreateGuestDto {
    @IsString()
    @IsNotEmpty()
    @MaxLength(60)
    name: string;
}
