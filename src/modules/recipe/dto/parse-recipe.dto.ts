import { IsOptional, IsString, IsUrl, MaxLength, MinLength } from 'class-validator';

/** Either pasted text or a link to a recipe page. */
export class ParseRecipeDto {
    /** Pasted recipe text: an Instagram caption, a website, a note. */
    @IsOptional()
    @IsString()
    @MinLength(20)
    @MaxLength(10000)
    text?: string;

    /** A public web page with a recipe; the server reads it. */
    @IsOptional()
    @IsUrl({ protocols: ['http', 'https'], require_protocol: true })
    @MaxLength(2000)
    url?: string;
}
