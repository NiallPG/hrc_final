import mongoose, { Document, Schema } from "mongoose";

export interface IMessage {
  role: "user" | "other";
  content: string;
  isCustomMessage?: boolean;
  timestamp: Date;
}

export interface IContext {
  place?: string;
  person?: string;
  personRole?: string;
  reason?: string;
  goal?: string;
  additionalInfo?: string;
}

export interface IConversation extends Document {
  userId: mongoose.Types.ObjectId;
  title: string;
  context: IContext;
  messages: IMessage[];
  status: "draft" | "active" | "inactive" | "archived" | "completed";
  notes?: string;
  rating?: number;
  createdAt: Date;
  updatedAt: Date;
}

const messageSchema = new Schema<IMessage>(
  {
    role: {
      type: String,
      enum: ["user", "other"],
      required: true,
    },
    content: {
      type: String,
      required: true,
    },
    isCustomMessage: {
      type: Boolean,
      default: false,
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const contextSchema = new Schema<IContext>(
  {
    place: {
      type: String,
      trim: true,
    },
    person: {
      type: String,
      trim: true,
    },
    personRole: {
      type: String,
      trim: true,
    },
    reason: {
      type: String,
      trim: true,
    },
    goal: {
      type: String,
      trim: true,
    },
    additionalInfo: {
      type: String,
      trim: true,
    },
  },
  { _id: false }
);

const conversationSchema = new Schema<IConversation>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, "Conversation title is required"],
      trim: true,
    },
    context: {
      type: contextSchema,
      required: true,
    },
    messages: {
      type: [messageSchema],
      default: [],
    },
    status: {
      type: String,
      enum: ["draft", "active", "inactive", "archived", "completed"],
      default: "draft",
    },
    notes: {
      type: String,
      trim: true,
    },
    rating: {
      type: Number,
      min: 1,
      max: 5,
    },
  },
  {
    timestamps: true,
  }
);

const Conversation = mongoose.model<IConversation>(
  "Conversation",
  conversationSchema
);

export default Conversation;
