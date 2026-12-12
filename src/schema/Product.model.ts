import mongoose, { Schema } from "mongoose";
import { Product } from "../libs/types/product";
import {
    ProductCollection,
    ProductSize,
    ProductStatus,
    ProductVolume,
} from "../libs/enums/product.enums";

const productSchema = new Schema<Product>(
    {
        shopId: {
            type: Schema.Types.ObjectId,
            ref: "Member",
            required: true,
        },

        productStatus: {
            type: String,
            enum: ProductStatus,
            default: ProductStatus.PAUSE,
        },


        productCollection: {
            type: String,
            enum: ProductCollection,
            required: true,
        },

        productName: {
            type: String,
            required: true,
        },

        productPrice: {
            type: Number,
            required: true,
        },

        productLeftCount: {
            type: Number,
            required: true,
        },

        productSize: {
            type: String,
            enum: ProductSize,
            default: ProductSize.MEDIUM,
        },

        productVolume: {
            type: Number,
            enum: ProductVolume,
            default: ProductVolume.ONE,
        },

        productDesc: {
            type: String,
            required: true,
        },

        productImages: {
            type: [String],
            default: [],
        },

        productViews: {
            type: Number,
            default: 0,
        },
    },
    { timestamps: true }, // createdAt, updatedAt
);

productSchema.index(
    { shopId: 1, productName: 1, productSize: 1, productVolume: 1 },
    { unique: true },
);


export default mongoose.model("Product", productSchema);