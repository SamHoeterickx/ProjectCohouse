import { Column, CreateDateColumn, Entity, Index, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn } from "typeorm";
import type { Relation } from "typeorm";
import { User } from "../../user/entity/user.entity.js";
import { House } from "../../house/entity/house.entity.js";

/** One line on a house's shared shopping list. */
@Entity()
@Index(['house', 'checked'])
export class ShoppingItem {

    @PrimaryGeneratedColumn('uuid')
    uuid: string;

    @ManyToOne(() => House, { nullable: false, onDelete: 'CASCADE' })
    house: Relation<House>;

    @Column()
    name: string;

    @Column({ type: 'integer', default: 1 })
    quantity: number;

    @Column({ type: 'text', nullable: true })
    notes: string | null;

    @Column({ type: 'boolean', default: false })
    checked: boolean;

    /** Hand-picked place among the open items; null (not placed yet) sorts after the placed ones. */
    @Column({ type: 'integer', nullable: true })
    position: number | null;

    @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
    added_by: Relation<User> | null;

    @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
    checked_by: Relation<User> | null;

    @Column({ type: 'timestamp', nullable: true })
    checked_at: Date | null;

    @UpdateDateColumn()
    updated_at: Date;

    @CreateDateColumn()
    created_at: Date;
}
