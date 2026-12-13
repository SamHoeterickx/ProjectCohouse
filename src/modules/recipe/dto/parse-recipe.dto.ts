import { IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator';

export class ParseRecipeDto {
    /** Pasted recipe text: an Instagram caption, a website, a note. */
    @IsString()
    @IsNotEmpty()
    @MinLength(20)
    @MaxLength(10000)
    text: string;
}
