import groupSchema from '~/schema/group';

export function createGroupModel(mongoose: typeof import('mongoose')) {
  return mongoose.models.Group || mongoose.model('Group', groupSchema);
}


