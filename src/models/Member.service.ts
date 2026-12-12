import MemberModel from "../schema/Member.model";
import { LoginInput, Member, MemberInput, MemberUpdateInput } from "../libs/types/member";
import Errors, { HttpCode, Message } from "../libs/utils/Errors";
import { MemberStatus, MemberType } from "../libs/enums/member.enum";
import * as bcrypt from "bcryptjs";
import { shapeIntoMongooseObjectId } from "../libs/utils/config";

class MemberService {
    private readonly memberModel;

    constructor() {
        this.memberModel = MemberModel;
    }

    /**SPA   */
    public async getShop(): Promise<Member> {
        const result = await this.memberModel
            .findOne({ memberType: MemberType.SHOP })
            .exec();
        if (!result) throw new Errors(HttpCode.NOT_FOUND, Message.NO_DATA_FOUND);

        return result;
    }


    public async signup(input: MemberInput): Promise<Member> {
        const salt = await bcrypt.genSalt();
        input.memberPassword = await bcrypt.hash(input.memberPassword, salt);

        try {
            const result = await this.memberModel.create(input);
            result.memberPassword = "";
            return result.toObject();
        } catch (err) {
            console.error("Error, model:signup", err);
            throw new Errors(HttpCode.BAD_REQUEST, Message.USED_NICK_PHONE);
        }
    }

    public async login(input: LoginInput): Promise<Member> {

        const member = await this.memberModel
            .findOne(
                {
                    memberNick: input.memberNick,
                    memberStatus: { $ne: MemberStatus.DELETE },
                },
                { memberNick: 1, memberPassword: 1, memberStatus: 1 }
            )
            .exec();
        if (!member) throw new Errors(HttpCode.NOT_FOUND, Message.NO_MEMBER_NICK);
        else if (member.memberStatus === MemberStatus.BLOCK) {
            throw new Errors(HttpCode.FORBIDDEN, Message.BLOCKED_USER);
        }


        const isMatch = await bcrypt.compare(
            input.memberPassword ?? "",
            member.memberPassword ?? ""
        );
        if (!isMatch) {
            throw new Errors(HttpCode.UNAUTHORIZED, Message.WRONG_PASSWORD);
        }

        const currentMember = await this.memberModel
            .findById(member._id)
            .lean()
            .exec();

        if (!currentMember) {
            throw new Errors(HttpCode.NOT_FOUND, Message.NO_MEMBER_NICK);
        }

        return currentMember;

    }

    public async getMemberDetail(member: Member): Promise<Member> {
        const memberId = shapeIntoMongooseObjectId(member._id);
        const result = await this.memberModel
            .findOne({ _id: memberId, memberStatus: MemberStatus.ACTIVE })
            .exec();
        if (!result) throw new Errors(HttpCode.NOT_FOUND, Message.NO_DATA_FOUND);

        return result;
    }

    public async updateMember(
        member: Member,
        input: MemberUpdateInput
    ): Promise<Member> {
        const memberId = shapeIntoMongooseObjectId(member._id);
        const result = await this.memberModel
            .findOneAndUpdate({ _id: memberId }, input, { new: true })
            .exec();
        if (!result) throw new Errors(HttpCode.NOT_MODIFIED, Message.UPDATE_FAILED);

        return result;
    }

    public async getTopUsers(): Promise<Member[]> {
        const result = await this.memberModel
            .find({
                memberStatus: MemberStatus.ACTIVE,
                memberPoints: { $gte: 1 },
            })
            .sort({ memberPoints: -1 })
            .limit(4)
            .exec();
        return result;
    }

    public async addUserPoint(
        member: Member,
        point: number
    ): Promise<Member | null> {
        const memberId = shapeIntoMongooseObjectId(member._id);

        const result = await this.memberModel
            .findOneAndUpdate(
                {
                    _id: memberId,
                    memberType: MemberType.USER,
                    memberStatus: MemberStatus.ACTIVE,
                },
                { $inc: { memberPoints: point } },
                { new: true }
            )
            .exec();

        return result as unknown as Member;
    }




    /**SSR   */


    public async processSignup(input: MemberInput): Promise<Member> {
        // Block only duplicate accounts, not every new signup
        const exist = await this.memberModel
            .findOne({
                $or: [
                    { memberNick: input.memberNick },
                    { memberPhone: input.memberPhone },
                ],
            })
            .exec();
        if (exist) throw new Errors(HttpCode.BAD_REQUEST, Message.CREATE_FAILED);

        const salt = await bcrypt.genSalt();
        input.memberPassword = await bcrypt.hash(input.memberPassword, salt);

        try {
            const result = await this.memberModel.create(input);
            result.memberPassword = '';
            return result;
        } catch (err) {
            console.log('Error, processSignup create:', err);
            throw new Errors(HttpCode.BAD_REQUEST, Message.CREATE_FAILED);
        }
    }

    public async processLogin(input: LoginInput): Promise<Member> {
        const member = await this.memberModel
            .findOne(
                { memberNick: input.memberNick },
                { memberNick: 1, memberPassword: 1 }
            )
            .exec();
        if (!member) throw new Errors(HttpCode.NOT_FOUND, Message.NO_MEMBER_NICK);

        const isMatch = await bcrypt.compare(
            input.memberPassword ?? "",
            member.memberPassword ?? ""
        );

        if (!isMatch) {
            throw new Errors(HttpCode.UNAUTHORIZED, Message.WRONG_PASSWORD);
        }

        const currentMember = await this.memberModel.findById(member._id).exec();
        if (!currentMember) {
            throw new Errors(HttpCode.NOT_FOUND, Message.NO_MEMBER_NICK);
        }

        return currentMember;
    }
    public async getUsers(shopId: string): Promise<Member[]> {
        const shopObjectId = shapeIntoMongooseObjectId(shopId);

        return await this.memberModel
            .aggregate([
                { $match: { memberType: MemberType.USER } },
                {
                    $lookup: {
                        from: "orders",
                        let: { uid: "$_id" },
                        pipeline: [
                            { $match: { $expr: { $eq: ["$memberId", "$$uid"] } } },
                            {
                                $lookup: {
                                    from: "orderItems",
                                    localField: "_id",
                                    foreignField: "orderId",
                                    as: "item",
                                },
                            },
                            { $unwind: "$item" },
                            {
                                $lookup: {
                                    from: "products",
                                    localField: "item.productId",

                                    foreignField: "_id",
                                    as: "product",
                                },
                            },
                            { $unwind: "$product" },
                            { $match: { "product.shopId": shopObjectId } },
                            {
                                $project: {
                                    orderStatus: 1,
                                    lineTotal: {
                                        $multiply: ["$item.itemQuantity", "$item.itemPrice"],
                                    },
                                },
                            },
                        ],
                        as: "shopOrders",
                    },
                },
                { $match: { "shopOrders.0": { $exists: true } } },
                {
                    $addFields: {
                        totalSpent: {
                            $sum: {
                                $map: {
                                    input: {
                                        $filter: {
                                            input: "$shopOrders",
                                            as: "o",
                                            cond: { $eq: ["$$o.orderStatus", "FINISH"] },
                                        },
                                    },
                                    as: "o",
                                    in: "$$o.lineTotal",
                                },
                            },
                        },
                    },
                },
                { $project: { shopOrders: 0, memberPassword: 0 } },
            ])
            .exec();
    }


    public async updateChosenUser(input: MemberUpdateInput): Promise<Member> {
        input._id = shapeIntoMongooseObjectId(input._id);
        const result = await this.memberModel
            .findByIdAndUpdate({ _id: input._id }, input, { new: true })
            .exec();
        if (!result) throw new Errors(HttpCode.NOT_MODIFIED, Message.UPDATE_FAILED);

        return result;
    }


}


export default MemberService;