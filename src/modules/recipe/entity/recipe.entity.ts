import { Column, CreateDateColumn, Entity, Index, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn } from "typeorm";
import type { Relation } from "typeorm";
import { User } from "../../user/entity/user.entity.js";
import { House } from "../../house/entity/house.entity.js";

export interface IIngredient {
    name: string;
    /** Free text ("200 g", "2 el"); empty when the recipe gives no amount. */
    amount: string;
}

/** A recipe in a house's shared recipe book. */
@Entity()
@Index(['house', 'created_at'])
export class Recipe {

    @PrimaryGeneratedColumn('uuid')
    uuid: string;

    @ManyToOne(() => House, { nullable: false, onDelete: 'CASCADE' })
    house: Relation<House>;

    @Column()
    title: string;

    @Column({ type: 'jsonb', default: () => "'[]'" })
    ingredients: IIngredient[];

    @Column({ type: 'text', nullable: true })
    instructions: string | null;

    @Column({ type: 'varchar', length: 500, nullable: true })
    source_url: string | null;

    @Column({ type: 'integer', nullable: true })
    servings: number | null;

    @Column({ type: 'integer', nullable: true })
    prep_minutes: number | null;

    /** Lowercase labels such as "vegetarisch" or "snel". */
    @Column({ type: 'jsonb', default: () => "'[]'" })
    tags: string[];

    @Column({ type: 'boolean', default: false })
    favorite: boolean;

    /** Secret in the public link; null while the recipe is not shared. Clearing it revokes the link. */
    @Column({ type: 'varchar', length: 64, nullable: true, unique: true })
    share_token: string | null;

    @Column({ type: 'date', nullable: true })
    last_cooked_at: string | null;

    @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
    added_by: Relation<User> | null;

    @UpdateDateColumn()
    updated_at: Date;

    @CreateDateColumn()
    created_at: Date;
}
