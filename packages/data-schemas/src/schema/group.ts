import { Schema } from 'mongoose';
import { PermissionTypes, Permissions } from 'librechat-data-provider';

// Reuse the same permission shape used by roles
const groupPermissionsSchema = new Schema(
  {
    [PermissionTypes.BOOKMARKS]: {
      [Permissions.USE]: { type: Boolean, default: true },
    },
    [PermissionTypes.PROMPTS]: {
      [Permissions.SHARED_GLOBAL]: { type: Boolean, default: false },
      [Permissions.USE]: { type: Boolean, default: true },
      [Permissions.CREATE]: { type: Boolean, default: true },
    },
    [PermissionTypes.MEMORIES]: {
      [Permissions.USE]: { type: Boolean, default: true },
      [Permissions.CREATE]: { type: Boolean, default: true },
      [Permissions.UPDATE]: { type: Boolean, default: true },
      [Permissions.READ]: { type: Boolean, default: true },
      [Permissions.OPT_OUT]: { type: Boolean, default: true },
    },
    [PermissionTypes.AGENTS]: {
      [Permissions.SHARED_GLOBAL]: { type: Boolean, default: false },
      [Permissions.USE]: { type: Boolean, default: true },
      [Permissions.CREATE]: { type: Boolean, default: true },
      [Permissions.MAX_CREATE]: { type: Number, default: 10 },
    },
    [PermissionTypes.MULTI_CONVO]: {
      [Permissions.USE]: { type: Boolean, default: true },
    },
    [PermissionTypes.TEMPORARY_CHAT]: {
      [Permissions.USE]: { type: Boolean, default: true },
    },
    [PermissionTypes.RUN_CODE]: {
      [Permissions.USE]: { type: Boolean, default: true },
    },
    [PermissionTypes.WEB_SEARCH]: {
      [Permissions.USE]: { type: Boolean, default: true },
    },
    [PermissionTypes.FILE_SEARCH]: {
      [Permissions.USE]: { type: Boolean, default: true },
    },
  },
  { _id: false },
);

const groupSchema = new Schema(
  {
    name: { type: String, required: true, unique: true, index: true },
    description: { type: String },
    requiresApproval: { type: Boolean, default: false },
    permissions: {
      type: groupPermissionsSchema,
      default: () => ({
        [PermissionTypes.BOOKMARKS]: { [Permissions.USE]: true },
        [PermissionTypes.PROMPTS]: {
          [Permissions.SHARED_GLOBAL]: false,
          [Permissions.USE]: true,
          [Permissions.CREATE]: true,
        },
        [PermissionTypes.MEMORIES]: {
          [Permissions.USE]: true,
          [Permissions.CREATE]: true,
          [Permissions.UPDATE]: true,
          [Permissions.READ]: true,
        },
        [PermissionTypes.AGENTS]: {
          [Permissions.SHARED_GLOBAL]: false,
          [Permissions.USE]: true,
          [Permissions.CREATE]: true,
          [Permissions.MAX_CREATE]: 10,
        },
        [PermissionTypes.MULTI_CONVO]: { [Permissions.USE]: true },
        [PermissionTypes.TEMPORARY_CHAT]: { [Permissions.USE]: true },
        [PermissionTypes.RUN_CODE]: { [Permissions.USE]: true },
        [PermissionTypes.WEB_SEARCH]: { [Permissions.USE]: true },
        [PermissionTypes.FILE_SEARCH]: { [Permissions.USE]: true },
      }),
    },
    limits: {
      agentMaxCreate: { type: Number },
      monthlyTokenCap: { type: Number },
    },
    allowedEndpoints: { type: Map, of: Boolean, default: {} },
    allowedModels: { type: Map, of: Boolean, default: {} }, // key format: endpoint::model
    allowedAgents: { type: [String], default: [] }, // agent string ids
  },
  { timestamps: true },
);

export default groupSchema;


