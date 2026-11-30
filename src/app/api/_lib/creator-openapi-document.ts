import { z } from "zod";
import { conversionSchema } from "../v1/referrals/conversions/_lib/conversion-schema";

function jsonResponse(description: string, example: Record<string, string>) {
  return {
    description,
    content: {
      "application/json": {
        schema: {
          type: "object",
          properties: Object.fromEntries(Object.keys(example).map((key) => [key, { type: "string" }])),
          required: Object.keys(example),
        },
        example,
      },
    },
  };
}

export const creatorOpenApiDocument = {
    openapi: "3.1.0",
    info: { title: "IELTS GoGlobal Creator API", version: "1.0.0" },
    servers: [{ url: "/" }],
    paths: {
      "/api/v1/referrals/conversions": {
        post: {
          operationId: "recordReferralConversion",
          summary: "Record a referred subscription sale",
          description: "Call from the payment backend after a successful referred B2C payment. Each successful request records a new sale and credits the full paid amount to the creator wallet.",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: z.toJSONSchema(conversionSchema, { io: "input", target: "draft-2020-12" }),
                example: {
                  referralCode: "V1StGXR8_Z5jdHi6B-myT",
                  subscribedAt: "2026-11-24T12:00:00Z",
                  paidAmount: 999.50,
                  currency: "INR",
                },
              },
            },
          },
          responses: {
            201: jsonResponse("Sale recorded and wallet credited.", { status: "recorded" }),
            400: jsonResponse("Invalid request body.", { error: "Invalid conversion" }),
            404: jsonResponse("Referral code was not found.", { error: "Unknown referral" }),
            500: { description: "Unexpected server error." },
          },
        },
      },
    },
};
