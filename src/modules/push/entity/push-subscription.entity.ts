import { Column, CreateDateColumn, Entity, Index, ManyToOne, PrimaryGeneratedColumn } from "typeorm";
import type { Relation } from "typeorm";
import { User } from "../../user/entity/user.entity.js";

/** One browser/phone that agreed to receive push messages for a user. */
@Entity()
@Index(['user'])
export class PushSubscription {

    @PrimaryGeneratedColumn('uuid')
    uuid: string;

    @ManyToOne(() => User, { nullable: false, onDelete: 'CASCADE' })
    user: Relation<User>;

    /** Unique per device; handed out by the browser's push service (Apple, Google, Mozilla). */
    @Column({ type: 'text', unique: true })
    endpoint: string;

    @Column()
    p256dh: string;

    @Column()
    auth: string;

    @CreateDateColumn()
    created_at: Date;
}
