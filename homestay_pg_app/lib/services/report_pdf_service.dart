import 'package:intl/intl.dart';
import 'package:pdf/pdf.dart';
import 'package:pdf/widgets.dart' as pw;

import '../data/models/models.dart';

class ReportPdfService {
  Future<pw.Document> buildPnlPdf({
    required CompanySettings company,
    required ProfitLossSummary summary,
    required List<Map<String, Object?>> expenseLines,
    required List<Map<String, Object?>> otherIncomeLines,
  }) async {
    final currency = NumberFormat.currency(locale: 'en_IN', symbol: '₹');
    final doc = pw.Document();
  final range =
        '${DateFormat('d MMM y').format(summary.start)} – ${DateFormat('d MMM y').format(summary.end)}';

    doc.addPage(
      pw.MultiPage(
        pageFormat: PdfPageFormat.a4,
        margin: const pw.EdgeInsets.all(32),
        build: (context) => [
          pw.Text(company.companyName, style: pw.TextStyle(fontSize: 20, fontWeight: pw.FontWeight.bold)),
          pw.Text('Branch: ${summary.branchLabel}'),
          pw.Text('Period: $range'),
          pw.SizedBox(height: 16),
          pw.Text(
            summary.isLoss ? 'Net loss' : 'Net profit',
            style: pw.TextStyle(fontSize: 16, fontWeight: pw.FontWeight.bold),
          ),
          pw.Text(currency.format(summary.netProfit)),
          pw.SizedBox(height: 8),
          pw.Text('Rent collected: ${currency.format(summary.rentIncome)}'),
          pw.Text('Other income: ${currency.format(summary.otherIncome)}'),
          pw.Text('Total expenses: ${currency.format(summary.totalExpenses)}'),
          pw.SizedBox(height: 24),
          pw.Text('Expenses', style: pw.TextStyle(fontWeight: pw.FontWeight.bold)),
          pw.SizedBox(height: 8),
          if (expenseLines.isEmpty)
            pw.Text('—')
          else
            pw.Table.fromTextArray(
              headers: ['Date', 'Category', 'Amount', 'Note'],
              data: expenseLines
                  .map(
                    (e) => [
                      e['expense_date'] as String,
                      e['category_name'] as String,
                      currency.format((e['amount'] as num).toDouble()),
                      (e['note'] as String?) ?? '',
                    ],
                  )
                  .toList(),
            ),
          pw.SizedBox(height: 16),
          pw.Text('Other income', style: pw.TextStyle(fontWeight: pw.FontWeight.bold)),
          pw.SizedBox(height: 8),
          if (otherIncomeLines.isEmpty)
            pw.Text('—')
          else
            pw.Table.fromTextArray(
              headers: ['Date', 'Type', 'Amount', 'Note'],
              data: otherIncomeLines
                  .map(
                    (e) => [
                      e['income_date'] as String,
                      e['income_type'] as String,
                      currency.format((e['amount'] as num).toDouble()),
                      (e['note'] as String?) ?? '',
                    ],
                  )
                  .toList(),
            ),
        ],
      ),
    );
    return doc;
  }
}
