export function deriveHandlingPolicy({ hazardClass, quantityKg, radioactive }) {
  const specialHandlingRequired = radioactive || ['1', '6'].includes(hazardClass) || quantityKg >= 500;
  return {
    handlingTier: radioactive || hazardClass === '1' ? 'critical' : specialHandlingRequired ? 'high' : 'standard',
    specialHandlingRequired,
    supervisorAuthorizationRequired: true,
    targetAcceptanceHours: radioactive || hazardClass === '1' ? 2 : specialHandlingRequired ? 6 : 12
  };
}
