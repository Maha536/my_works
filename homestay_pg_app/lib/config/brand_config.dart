/// White-label defaults — override per client build / flavor.
class BrandConfig {
  const BrandConfig({
    this.appName = 'Homestay PG',
    this.companyDisplayName = 'My Homestay',
    this.rentDueStartDay = 1,
    this.rentDueEndDay = 10,
  });

  final String appName;
  final String companyDisplayName;
  final int rentDueStartDay;
  final int rentDueEndDay;

  static const BrandConfig current = BrandConfig();
}
