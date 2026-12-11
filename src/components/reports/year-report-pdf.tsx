import { Document, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import { formatDate, formatRupees } from "@/lib/format";
import { formatMonth } from "@/lib/months";
import type { YearReport } from "@/lib/reports";

const styles = StyleSheet.create({
  page: { padding: 40, fontSize: 9, fontFamily: "Helvetica", color: "#171717" },
  title: { fontSize: 16, fontWeight: "bold" },
  subtitle: { fontSize: 10, color: "#525252", marginBottom: 16 },
  section: { fontSize: 11, fontWeight: "bold", marginTop: 14, marginBottom: 6 },
  table: { borderWidth: 1, borderColor: "#d4d4d4" },
  row: { flexDirection: "row", borderBottomWidth: 1, borderBottomColor: "#e5e5e5" },
  headRow: { backgroundColor: "#f5f5f5" },
  cell: { paddingVertical: 4, paddingHorizontal: 6 },
  text: { fontSize: 8.5 },
  right: { textAlign: "right" },
  footer: {
    position: "absolute",
    bottom: 24,
    left: 40,
    right: 40,
    fontSize: 8,
    color: "#737373",
    textAlign: "center",
    borderTopWidth: 1,
    borderTopColor: "#e5e5e5",
    paddingTop: 6,
  },
});

const MONTH_COLS = ["20%", "16%", "16%", "16%", "16%", "16%"] as const;
const COMMISSION_COLS = ["12%", "24%", "22%", "14%", "14%", "14%"] as const;

function HeadRow({ labels, widths }: { labels: readonly string[]; widths: readonly string[] }) {
  return (
    <View style={[styles.row, styles.headRow]}>
      {labels.map((label, i) => (
        <Text
          key={label}
          style={[styles.cell, styles.text, { width: widths[i] ?? "10%", fontWeight: "bold" }, i > 0 ? styles.right : undefined]}
        >
          {label}
        </Text>
      ))}
    </View>
  );
}

function MoneyCell({ value, width, bold }: { value: number; width: string; bold?: boolean }) {
  return (
    <Text style={[styles.cell, styles.right, styles.text, { width }, bold ? { fontWeight: "bold" } : undefined]}>
      {formatRupees(value)}
    </Text>
  );
}

function TextCell({ children, width, bold }: { children: string; width: string; bold?: boolean }) {
  return (
    <Text style={[styles.cell, styles.text, { width }, bold ? { fontWeight: "bold" } : undefined]}>{children}</Text>
  );
}

/** The year report as a PDF document. Rendered on the server by the /reports/pdf route. */
export function YearReportPdf({ report, issuedBy }: { report: YearReport; issuedBy: string }) {
  const t = report.totals;

  return (
    <Document title={`AIOU Desk report ${report.year}`} author="AIOU Desk">
      <Page size="A4" style={styles.page}>
        <Text style={styles.title}>Report for {report.year}</Text>
        <Text style={styles.subtitle}>Month by month, and the commission from each confirmed admission.</Text>

        <Text style={styles.section}>Month by month</Text>
        <View style={styles.table}>
          <HeadRow labels={["Month", "Commission", "Collected", "Other income", "Expenses", "Net"]} widths={MONTH_COLS} />
          {report.months.map((m) => (
            <View key={m.month} style={styles.row}>
              <TextCell width={MONTH_COLS[0]}>{formatMonth(m.month.slice(0, 7))}</TextCell>
              <MoneyCell value={m.commission} width={MONTH_COLS[1]} />
              <MoneyCell value={m.collected} width={MONTH_COLS[2]} />
              <MoneyCell value={m.otherIncome} width={MONTH_COLS[3]} />
              <MoneyCell value={m.expenses} width={MONTH_COLS[4]} />
              <MoneyCell value={m.net} width={MONTH_COLS[5]} bold />
            </View>
          ))}
          <View style={[styles.row, { borderBottomWidth: 0 }]}>
            <TextCell width={MONTH_COLS[0]} bold>
              Year
            </TextCell>
            <MoneyCell value={t.commission} width={MONTH_COLS[1]} bold />
            <MoneyCell value={t.collected} width={MONTH_COLS[2]} bold />
            <MoneyCell value={t.otherIncome} width={MONTH_COLS[3]} bold />
            <MoneyCell value={t.expenses} width={MONTH_COLS[4]} bold />
            <MoneyCell value={t.net} width={MONTH_COLS[5]} bold />
          </View>
        </View>

        <Text style={styles.section}>Commission by admission</Text>
        {report.commissionLines.length === 0 ? (
          <Text style={styles.text}>No admission was confirmed in {report.year}.</Text>
        ) : (
          <View style={styles.table}>
            <HeadRow
              labels={["Confirmed", "Student", "Programme", "Student fees", "AIOU fees", "Commission"]}
              widths={COMMISSION_COLS}
            />
            {report.commissionLines.map((c) => (
              <View key={c.admissionId} style={styles.row}>
                <TextCell width={COMMISSION_COLS[0]}>{formatDate(c.confirmedOn)}</TextCell>
                <TextCell width={COMMISSION_COLS[1]}>{c.studentName}</TextCell>
                <TextCell width={COMMISSION_COLS[2]}>{c.programme}</TextCell>
                <MoneyCell value={c.studentFees} width={COMMISSION_COLS[3]} />
                <MoneyCell value={c.aiouFees} width={COMMISSION_COLS[4]} />
                <Text
                  style={[
                    styles.cell,
                    styles.right,
                    styles.text,
                    { width: COMMISSION_COLS[5], fontWeight: "bold" },
                  ]}
                >
                  {c.commission === null ? "AIOU fee missing" : formatRupees(c.commission)}
                </Text>
              </View>
            ))}
          </View>
        )}

        <Text style={styles.footer} fixed>
          {issuedBy}
        </Text>
      </Page>
    </Document>
  );
}
