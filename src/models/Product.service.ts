import Errors, { HttpCode, Message } from "../libs/utils/Errors";
import { Product, ProductInput, ProductInquiry, ProductUpdateInput } from "../libs/types/product";
import ProductModel from "../schema/Product.model";
import { shapeIntoMongooseObjectId } from "../libs/utils/config";
import { ProductStatus } from "../libs/enums/product.enums";
import { T } from "../libs/types/common";
import { Types } from "mongoose";
import ViewService from "./View.service";
import { ViewInput } from "../libs/types/view";
import { ViewGroup } from "../libs/enums/view.enum";

class ProductService {
    private readonly productModel;
    public viewService;

    constructor() {
        this.productModel = ProductModel;
        this.viewService = new ViewService();
    }

    /** SPA */
    public async getProducts(inquiry: ProductInquiry): Promise<Product[]> {
        const match: T = { productStatus: ProductStatus.PROCESS };

        if (inquiry.productCollection) {
            match.productCollection = inquiry.productCollection;
        }

        if (inquiry.search) {
            const escaped = inquiry.search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
            match.productName = { $regex: new RegExp(escaped, "i") };
        }
        // Safe defaults so $skip / $limit never receive NaN
        const page = Number(inquiry.page) || 1;
        const limit = Number(inquiry.limit) || 8;
        const orderField = inquiry.order || "createdAt";

        const sort: T =
            orderField === "productPrice"
                ? { [orderField]: 1 }
                : { [orderField]: -1 };

        const result = await this.productModel
            .aggregate([
                { $match: match },
                { $sort: sort },
                { $skip: (page - 1) * limit },
                { $limit: limit },
            ])
            .exec();

        // aggregate() returns [] (never null) when nothing matches,
        // so an empty tab simply returns an empty array.
        return result;
    }

    public async getProduct(
        memberId: Types.ObjectId | null,
        id: string
    ): Promise<Product> {
        const productId = shapeIntoMongooseObjectId(id);

        let result = await this.productModel
            .findOne({
                _id: productId,
                productStatus: ProductStatus.PROCESS,
            })
            .exec();
        if (!result) throw new Errors(HttpCode.NOT_FOUND, Message.NO_DATA_FOUND);

        if (memberId) {
            // Check Existence
            const input: ViewInput = {
                memberId: memberId,
                viewRefId: productId,
                viewGroup: ViewGroup.PRODUCT,
            };
            const existView = await this.viewService.checkViewExistence(input);

            console.log("exist:", existView);
            if (!existView) {
                // Insert New View Log
                await this.viewService.insertMemberView(input);

                // Increase counts
                const updatedProduct = await this.productModel
                    .findByIdAndUpdate(
                        productId,
                        { $inc: { productViews: +1 } },
                        { new: true }
                    )
                    .exec();
                if (!updatedProduct) throw new Errors(HttpCode.NOT_FOUND, Message.NO_DATA_FOUND);
                result = updatedProduct;
            }
        }
        return result;
    }

    /** SSR **/
    public async createNewProduct(input: ProductInput): Promise<Product> {
        try {
            // New products are visible on the public page right away.
            // If the input already has a productStatus, it overrides this default.
            return await this.productModel.create({
                productStatus: ProductStatus.PROCESS,
                ...input,
            });
        } catch (err) {
            console.log("Error, model:createNewProduct:", err);
            throw new Errors(HttpCode.BAD_REQUEST, Message.CREATE_FAILED);
        }
    }

    public async getAllProducts(shopId: string): Promise<Product[]> {
        return await this.productModel
            .find({
                shopId: shapeIntoMongooseObjectId(shopId),
                productStatus: { $ne: ProductStatus.DELETE },
            })
            .exec();
    }

    public async updateChosenProduct(
        shopId: string,
        id: string,
        input: ProductUpdateInput
    ): Promise<Product> {
        const result = await this.productModel
            .findOneAndUpdate(
                {
                    _id: shapeIntoMongooseObjectId(id),
                    shopId: shapeIntoMongooseObjectId(shopId), // only the owner can edit
                },
                input,
                { new: true }
            )
            .exec();
        if (!result) throw new Errors(HttpCode.NOT_MODIFIED, Message.UPDATE_FAILED);

        return result;
    }
}
export default ProductService;