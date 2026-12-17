import 'package:url_launcher/url_launcher.dart';

String normalizeIndianPhone(String raw) {
  var digits = raw.replaceAll(RegExp(r'\D'), '');
  if (digits.length == 10) {
    digits = '91$digits';
  } else if (digits.startsWith('0') && digits.length == 11) {
    digits = '91${digits.substring(1)}';
  }
  return digits;
}

Future<bool> openWhatsAppChat({
  required String phone,
  String? message,
}) async {
  final normalized = normalizeIndianPhone(phone);
  final encoded = message != null ? Uri.encodeComponent(message) : '';
  final uri = Uri.parse(
    encoded.isEmpty
        ? 'https://wa.me/$normalized'
        : 'https://wa.me/$normalized?text=$encoded',
  );
  return launchUrl(uri, mode: LaunchMode.externalApplication);
}

String rentReminderMessage({
  required String tenantName,
  required String roomLabel,
  required double amountDue,
  required String periodLabel,
}) {
  return 'Hi $tenantName, friendly reminder: rent for $periodLabel (Room $roomLabel) '
      '₹${amountDue.toStringAsFixed(0)} is due. Please pay by the 10th. Thank you.';
}
