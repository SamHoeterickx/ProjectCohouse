import { Column, CreateDateColumn, Entity, Index, ManyToOne, PrimaryGeneratedColumn } from "typeorm";
import type { Relation } from "typeorm";
import { User } from "../../user/entity/user.entity.js";
import { House } from "../../house/entity/house.entity.js";
import { Activity } from "../../activity/entity/activity.entity.js";

/** One housemate's copy of an activity: tells them someone else did something in their house. */
@Entity()
@Index(['user', 'created_at'])
@Index(['user', 'read_at'])
export class Notification {

    @PrimaryGeneratedColumn('uuid')
    uuid: string;

    @ManyToOne(() => User, { nullable: false, onDelete: 'CASCADE' })
    user: Relation<User>;

    @ManyToOne(() => House, { nullable: false, onDelete: 'CASCADE' })
    house: Relation<House>;

    @ManyToOne(() => Activity, { nullable: false, onDelete: 'CASCADE' })
    activity: Relation<Activity>;

    @Column({ type: 'timestamp', nullable: true })
    read_at: Date | null;

    @CreateDateColumn()
    created_at: Date;
}
