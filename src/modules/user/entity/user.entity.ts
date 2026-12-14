import { Column, CreateDateColumn, Entity, Index, ManyToOne, OneToMany, PrimaryGeneratedColumn, UpdateDateColumn } from "typeorm";
import type { Relation } from "typeorm";
import { Exclude } from "class-transformer";
import { HouseUser } from "./house_user.entity.js";
import { House } from "../../house/entity/house.entity.js";

@Entity()
export class User {

    @PrimaryGeneratedColumn('uuid')
    uuid: string;

    @Column()
    name: string;

    @Column()
    email: string;

    @Exclude()
    @Column()
    password: string;

    /**
     * A guest is a login-less user that belongs to one house (someone who eats along now and then).
     * It takes part in expenses and settlements like a housemate but is never a house member.
     */
    @Column({ type: 'boolean', default: false })
    is_guest: boolean;

    @Index()
    @ManyToOne(() => House, { nullable: true, onDelete: 'CASCADE' })
    guest_house: Relation<House> | null;

    @OneToMany(
        () => HouseUser, 
        (houseUser) => houseUser.user
    )
    houseUser: HouseUser[];

    get houses(): House[] {
        return (this.houseUser ?? []).map(houseUser => houseUser.house);
    }

    @Exclude()
    @Column({
        type: 'varchar',
        nullable: true,
        select: false
    })
    hashedRefreshToken: string | null;

    @UpdateDateColumn()
    updated_at: Date;

    @CreateDateColumn()
    created_at: Date;
}