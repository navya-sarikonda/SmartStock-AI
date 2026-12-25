export const getUserCompanyName = (user) => {
  return String(user?.companyName || '').trim();
};

/**
 * Builds a strict MongoDB filter object scoping queries to the authenticated
 * user's company. Ensures one company can never read or modify another
 * company's inventory, transactions, or AI chat history.
 */
export const buildCompanyFilter = (user) => {
  const companyName = getUserCompanyName(user);
  return { companyName };
};

export const stampCompany = (payload, user) => ({
  ...payload,
  companyName: getUserCompanyName(user),
});

