export const isOrganizationRelation = (item, entityId) =>
  item.from?.type === 'ORGANIZATION' &&
  item.to?.type === 'ORGANIZATION' &&
  (item.from.id === entityId || item.to.id === entityId)
