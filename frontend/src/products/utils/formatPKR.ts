// Shared PKR formatter: formatPKR(12500) -> "Rs. 12,500"
const nf = new Intl.NumberFormat("en-PK", { maximumFractionDigits: 2 });
export const formatPKR = (n: number) => `Rs. ${nf.format(Number(n) || 0)}`;
