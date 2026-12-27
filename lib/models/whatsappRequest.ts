// Demandes de commande envoyées par WhatsApp, à confirmer par l'équipe.
// Collection séparée de `orders` : une demande n'est pas une vente.
import { Schema, model, models } from "mongoose";
import { WHATSAPP_REQUEST_STATUS } from "@/lib/whatsapp-request";

const whatsappRequestSchema = new Schema(
  {
    _id: { type: String, required: true }, // identifiant unique créé par le formulaire : un double clic n'enregistre qu'une demande
    status: { type: String, required: true, default: WHATSAPP_REQUEST_STATUS },
    products: [{
      _id: false,
      productId: { type: String, required: true },
      title: { type: String, required: true },
      quantity: { type: Number, required: true },
      price: { type: Number, required: true },
      discount: { type: Number, default: 0 },
      unitPrice: { type: Number, required: true },
      lineTotal: { type: Number, required: true },
    }],
    productsTotal: { type: Number, required: true },
    shippingCost: { type: Number, default: null },
    currency: { type: String, enum: ["XOF", "USD"], required: true },
    phone: { type: String, required: true },
    address: { type: String, required: true },
    deliveryCountry: { type: String, required: true },
    customerName: { type: String, default: "" },
    note: { type: String, default: "" },
  },
  // La collection naît avec la première demande, pas au démarrage du site.
  { timestamps: true, collection: "whatsapp_requests", autoIndex: false, autoCreate: false }
);

const WhatsAppRequestModel = models.whatsappRequest || model("whatsappRequest", whatsappRequestSchema);
export default WhatsAppRequestModel;
