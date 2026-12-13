export function summarizeFees(fees) {
  const total = fees.reduce(
    (sum, item) => sum + (Number(item.agreed_amount) || 0),
    0
  );
  const uniqueCases = new Set(fees.map((item) => item.case_id).filter(Boolean)).size;

  return { total, uniqueCases };
}
