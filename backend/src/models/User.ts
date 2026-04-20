import mongoose, { Document, Schema } from "mongoose";
import bcrypt from "bcryptjs";

// ========================
// SUB-DOCUMENT INTERFACES
// ========================

export interface IUserProfile {
  displayName?: string;
  avatar?: string;
  bio?: string;
  timezone?: string;
  language?: string;
}

export interface IUserSettings {
  aiResponseStyle: "concise" | "detailed" | "balanced";
  suggestionsCount: number;
  practiceReminders: boolean;
  weeklyDigest: boolean;
  theme: "light" | "dark" | "system";
  analyticsEnabled: boolean;
  fontSize: "small" | "medium" | "large" | "extraLarge";
  highContrast: boolean;
}

export interface INarrativeCompetencies {
  choiceAgency: number;
  socialContext: number;
  selfEventConnections: number;
  nonLinearPathways: number;
  narrativeDevelopment: number;
}

export interface IOnboardingProfile {
  profession?: string;
  role?: string;
  industry?: string;
  yearsExperience?: number;
  primaryGoal?: string;
  communicationGoals: string[];
  challengingSituations: string[];
  challengeDescription?: string;
  comfortLevel: number;
  priorExperience?: "none" | "some_reading" | "workshops" | "coaching" | "extensive";
  narrativeCompetencies: INarrativeCompetencies;
  completedAt?: Date;
  skippedAt?: Date;
  currentStep: number;
  isComplete: boolean;
}

export interface IDimensionScore {
  score: number;
  label: "low" | "moderate" | "high";
  description: string;
}

export interface IConflictStyle {
  value: "avoiding" | "accommodating" | "compromising" | "competing" | "collaborating";
  description: string;
}

export interface IPersonalityProfile {
  dimensions: {
    assertiveness: IDimensionScore;
    empathy: IDimensionScore;
    directness: IDimensionScore;
    conflictStyle: IConflictStyle;
  };
  strengths: string[];
  growthAreas: string[];
  confidence: number;
  evidenceCount: number;
  summary: string;
  generatedAt: Date;
}

// ========================
// USER INTERFACE
// ========================

export interface IUser extends Document {
  email: string;
  password: string;
  name: string;
  profile: IUserProfile;
  settings: IUserSettings;
  onboarding: IOnboardingProfile;
  personalitySummary?: string;
  personalitySummaryGeneratedAt?: Date;
  personalityProfile?: IPersonalityProfile;
  personalityProfileGeneratedAt?: Date;
  personalityEvidenceCount?: number;
  createdAt: Date;
  updatedAt: Date;
  comparePassword(candidatePassword: string): Promise<boolean>;
}

// ========================
// SUB-DOCUMENT SCHEMAS
// ========================

const profileSchema = new Schema<IUserProfile>(
  {
    displayName: { type: String, trim: true },
    avatar: { type: String, trim: true },
    bio: { type: String, trim: true, maxlength: 500 },
    timezone: { type: String, trim: true, default: "UTC" },
    language: { type: String, trim: true, default: "en" },
  },
  { _id: false }
);

const settingsSchema = new Schema<IUserSettings>(
  {
    aiResponseStyle: {
      type: String,
      enum: ["concise", "detailed", "balanced"],
      default: "balanced",
    },
    suggestionsCount: {
      type: Number,
      min: 2,
      max: 6,
      default: 4,
    },
    practiceReminders: { type: Boolean, default: true },
    weeklyDigest: { type: Boolean, default: true },
    theme: {
      type: String,
      enum: ["light", "dark", "system"],
      default: "system",
    },
    analyticsEnabled: { type: Boolean, default: true },
    fontSize: {
      type: String,
      enum: ["small", "medium", "large", "extraLarge"],
      default: "medium",
    },
    highContrast: { type: Boolean, default: false },
  },
  { _id: false }
);

const dimensionScoreSchema = new Schema<IDimensionScore>(
  {
    score: { type: Number, min: 0, max: 10, required: true },
    label: { type: String, enum: ["low", "moderate", "high"], required: true },
    description: { type: String, required: true },
  },
  { _id: false }
);

const conflictStyleSchema = new Schema<IConflictStyle>(
  {
    value: {
      type: String,
      enum: ["avoiding", "accommodating", "compromising", "competing", "collaborating"],
      required: true,
    },
    description: { type: String, required: true },
  },
  { _id: false }
);

const personalityProfileSchema = new Schema<IPersonalityProfile>(
  {
    dimensions: {
      assertiveness: { type: dimensionScoreSchema, required: true },
      empathy: { type: dimensionScoreSchema, required: true },
      directness: { type: dimensionScoreSchema, required: true },
      conflictStyle: { type: conflictStyleSchema, required: true },
    },
    strengths: { type: [String], default: [] },
    growthAreas: { type: [String], default: [] },
    confidence: { type: Number, min: 0, max: 1, required: true },
    evidenceCount: { type: Number, min: 0, required: true },
    summary: { type: String, required: true },
    generatedAt: { type: Date, required: true },
  },
  { _id: false }
);

const narrativeCompetenciesSchema = new Schema<INarrativeCompetencies>(
  {
    choiceAgency: { type: Number, min: 0, max: 5, default: 0 },
    socialContext: { type: Number, min: 0, max: 5, default: 0 },
    selfEventConnections: { type: Number, min: 0, max: 5, default: 0 },
    nonLinearPathways: { type: Number, min: 0, max: 5, default: 0 },
    narrativeDevelopment: { type: Number, min: 0, max: 5, default: 0 },
  },
  { _id: false }
);

const onboardingSchema = new Schema<IOnboardingProfile>(
  {
    profession: { type: String, trim: true },
    role: { type: String, trim: true },
    industry: { type: String, trim: true },
    yearsExperience: { type: Number, min: 0 },
    primaryGoal: { type: String, trim: true },
    communicationGoals: { type: [String], default: [] },
    challengingSituations: { type: [String], default: [] },
    challengeDescription: { type: String, trim: true },
    comfortLevel: { type: Number, min: 1, max: 5, default: 3 },
    priorExperience: {
      type: String,
      enum: ["none", "some_reading", "workshops", "coaching", "extensive"],
    },
    narrativeCompetencies: {
      type: narrativeCompetenciesSchema,
      default: () => ({}),
    },
    completedAt: { type: Date },
    skippedAt: { type: Date },
    currentStep: { type: Number, default: 0 },
    isComplete: { type: Boolean, default: false },
  },
  { _id: false }
);

// ========================
// USER SCHEMA
// ========================

const userSchema = new Schema<IUser>(
  {
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      match: [
        /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/,
        "Please provide a valid email address",
      ],
    },
    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: [6, "Password must be at least 6 characters long"],
      select: false, // Don't include password by default in queries
    },
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
    },
    profile: {
      type: profileSchema,
      default: () => ({}),
    },
    settings: {
      type: settingsSchema,
      default: () => ({}),
    },
    onboarding: {
      type: onboardingSchema,
      default: () => ({}),
    },
    personalitySummary: { type: String, trim: true },
    personalitySummaryGeneratedAt: { type: Date },
    personalityProfile: { type: personalityProfileSchema, default: undefined },
    personalityProfileGeneratedAt: { type: Date },
    personalityEvidenceCount: { type: Number, default: 0 },
  },
  {
    timestamps: true,
  }
);

// Hash password before saving
userSchema.pre("save", async function (next) {
  // Only hash the password if it has been modified (or is new)
  if (!this.isModified("password")) {
    return next();
  }

  try {
    // Generate salt and hash password
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error: any) {
    next(error);
  }
});

// Method to compare passwords
userSchema.methods.comparePassword = async function (
  candidatePassword: string
): Promise<boolean> {
  try {
    return await bcrypt.compare(candidatePassword, this.password);
  } catch (error) {
    return false;
  }
};

const User = mongoose.model<IUser>("User", userSchema);

export default User;
