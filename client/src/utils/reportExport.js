import moment from "moment";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";

const HEADERS = ["Date", "Amount", "Type", "Category", "Reference", "Description"];

// Normalise a transaction into the six display fields shared by both formats.
// The reference falls back to the legacy (pre-rename) `refrence` field so
// older documents still export their reference value.
const toRow = (transaction) => [
  moment(transaction.date).format("YYYY-MM-DD"),
  transaction.amount ?? "",
  transaction.type ?? "",
  transaction.category ?? "",
  transaction.reference || transaction.refrence || "",
  transaction.description ?? "",
];

const fileStamp = () => moment().format("YYYYMMDD-HHmmss");

// Escape one CSV field per RFC 4180: quote when it contains a comma,
// quote or newline, and double any internal quotes.
const escapeCSVField = (value) => {
  const text = String(value ?? "");
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

const triggerDownload = (blob, filename) => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

export const downloadCSV = (transactions) => {
  const lines = [
    HEADERS.join(","),
    ...transactions.map((transaction) =>
      toRow(transaction).map(escapeCSVField).join(",")
    ),
  ];
  const blob = new Blob([lines.join("\r\n")], { type: "text/csv;charset=utf-8;" });
  triggerDownload(blob, `expense-report-${fileStamp()}.csv`);
};

const summarize = (transactions) => {
  const totalIncome = transactions
    .filter((t) => t.type === "income")
    .reduce((acc, t) => acc + Number(t.amount || 0), 0);
  const totalExpense = transactions
    .filter((t) => t.type === "expense")
    .reduce((acc, t) => acc + Number(t.amount || 0), 0);
  return {
    count: transactions.length,
    totalIncome,
    totalExpense,
    netBalance: totalIncome - totalExpense,
  };
};

export const downloadPDF = (transactions) => {
  const doc = new jsPDF();
  const { count, totalIncome, totalExpense, netBalance } =
    summarize(transactions);

  doc.setFontSize(16);
  doc.text("Expense Report", 14, 16);
  doc.setFontSize(10);
  doc.text(`Generated: ${moment().format("YYYY-MM-DD HH:mm:ss")}`, 14, 24);
  doc.text(`Total transactions: ${count}`, 14, 32);
  doc.text(`Total income: ${totalIncome}`, 14, 38);
  doc.text(`Total expense: ${totalExpense}`, 14, 44);
  doc.text(`Net balance: ${netBalance}`, 14, 50);

  autoTable(doc, {
    head: [HEADERS],
    body: transactions.map(toRow),
    startY: 56,
    styles: { fontSize: 9 },
    headStyles: { fillColor: [22, 163, 74] },
  });

  const pageCount = doc.internal.getNumberOfPages();
  for (let i = 1; i <= pageCount; i += 1) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.text(`Page ${i} of ${pageCount}`, doc.internal.pageSize.getWidth() - 30, doc.internal.pageSize.getHeight() - 8);
  }

  doc.save(`expense-report-${fileStamp()}.pdf`);
};
