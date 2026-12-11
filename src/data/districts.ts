/**
 * Pakistan provinces and districts (carried over from the earlier build; check before relying on it).
 * A district `code` is saved in the database: never change or reuse one.
 */

export interface Province {
  code: string;
  name: string;
}

export interface District {
  code: string;
  name: string;
  provinceCode: ProvinceCode;
}

export const PROVINCES = [
  { code: "punjab", name: "Punjab" },
  { code: "sindh", name: "Sindh" },
  { code: "khyber-pakhtunkhwa", name: "Khyber Pakhtunkhwa" },
  { code: "balochistan", name: "Balochistan" },
  { code: "islamabad", name: "Islamabad Capital Territory" },
  { code: "ajk", name: "Azad Jammu & Kashmir" },
  { code: "gilgit-baltistan", name: "Gilgit-Baltistan" },
] as const satisfies readonly Province[];

export type ProvinceCode = (typeof PROVINCES)[number]["code"];

export const DISTRICTS = [
  { code: "attock", name: "Attock", provinceCode: "punjab" },
  { code: "bahawalnagar", name: "Bahawalnagar", provinceCode: "punjab" },
  { code: "bahawalpur", name: "Bahawalpur", provinceCode: "punjab" },
  { code: "bhakkar", name: "Bhakkar", provinceCode: "punjab" },
  { code: "chakwal", name: "Chakwal", provinceCode: "punjab" },
  { code: "chiniot", name: "Chiniot", provinceCode: "punjab" },
  { code: "dera-ghazi-khan", name: "Dera Ghazi Khan", provinceCode: "punjab" },
  { code: "faisalabad", name: "Faisalabad", provinceCode: "punjab" },
  { code: "gujranwala", name: "Gujranwala", provinceCode: "punjab" },
  { code: "gujrat", name: "Gujrat", provinceCode: "punjab" },
  { code: "hafizabad", name: "Hafizabad", provinceCode: "punjab" },
  { code: "jhang", name: "Jhang", provinceCode: "punjab" },
  { code: "jhelum", name: "Jhelum", provinceCode: "punjab" },
  { code: "kasur", name: "Kasur", provinceCode: "punjab" },
  { code: "khanewal", name: "Khanewal", provinceCode: "punjab" },
  { code: "khushab", name: "Khushab", provinceCode: "punjab" },
  { code: "kot-addu", name: "Kot Addu", provinceCode: "punjab" },
  { code: "lahore", name: "Lahore", provinceCode: "punjab" },
  { code: "layyah", name: "Layyah", provinceCode: "punjab" },
  { code: "lodhran", name: "Lodhran", provinceCode: "punjab" },
  { code: "mandi-bahauddin", name: "Mandi Bahauddin", provinceCode: "punjab" },
  { code: "mianwali", name: "Mianwali", provinceCode: "punjab" },
  { code: "multan", name: "Multan", provinceCode: "punjab" },
  { code: "muzaffargarh", name: "Muzaffargarh", provinceCode: "punjab" },
  { code: "nankana-sahib", name: "Nankana Sahib", provinceCode: "punjab" },
  { code: "narowal", name: "Narowal", provinceCode: "punjab" },
  { code: "okara", name: "Okara", provinceCode: "punjab" },
  { code: "pakpattan", name: "Pakpattan", provinceCode: "punjab" },
  { code: "rahim-yar-khan", name: "Rahim Yar Khan", provinceCode: "punjab" },
  { code: "rajanpur", name: "Rajanpur", provinceCode: "punjab" },
  { code: "rawalpindi", name: "Rawalpindi", provinceCode: "punjab" },
  { code: "sahiwal", name: "Sahiwal", provinceCode: "punjab" },
  { code: "sargodha", name: "Sargodha", provinceCode: "punjab" },
  { code: "sheikhupura", name: "Sheikhupura", provinceCode: "punjab" },
  { code: "sialkot", name: "Sialkot", provinceCode: "punjab" },
  { code: "toba-tek-singh", name: "Toba Tek Singh", provinceCode: "punjab" },
  { code: "vehari", name: "Vehari", provinceCode: "punjab" },
  { code: "wazirabad", name: "Wazirabad", provinceCode: "punjab" },
  { code: "talagang", name: "Talagang", provinceCode: "punjab" },
  { code: "murree", name: "Murree", provinceCode: "punjab" },
  { code: "taunsa", name: "Taunsa", provinceCode: "punjab" },
  { code: "badin", name: "Badin", provinceCode: "sindh" },
  { code: "dadu", name: "Dadu", provinceCode: "sindh" },
  { code: "ghotki", name: "Ghotki", provinceCode: "sindh" },
  { code: "hyderabad", name: "Hyderabad", provinceCode: "sindh" },
  { code: "jacobabad", name: "Jacobabad", provinceCode: "sindh" },
  { code: "jamshoro", name: "Jamshoro", provinceCode: "sindh" },
  { code: "karachi-central", name: "Karachi Central", provinceCode: "sindh" },
  { code: "karachi-east", name: "Karachi East", provinceCode: "sindh" },
  { code: "karachi-south", name: "Karachi South", provinceCode: "sindh" },
  { code: "karachi-west", name: "Karachi West", provinceCode: "sindh" },
  { code: "korangi", name: "Korangi", provinceCode: "sindh" },
  { code: "malir", name: "Malir", provinceCode: "sindh" },
  { code: "keamari", name: "Keamari", provinceCode: "sindh" },
  { code: "kashmore", name: "Kashmore", provinceCode: "sindh" },
  { code: "khairpur", name: "Khairpur", provinceCode: "sindh" },
  { code: "larkana", name: "Larkana", provinceCode: "sindh" },
  { code: "matiari", name: "Matiari", provinceCode: "sindh" },
  { code: "mirpur-khas", name: "Mirpur Khas", provinceCode: "sindh" },
  { code: "naushahro-feroze", name: "Naushahro Feroze", provinceCode: "sindh" },
  { code: "qambar-shahdadkot", name: "Qambar Shahdadkot", provinceCode: "sindh" },
  { code: "sanghar", name: "Sanghar", provinceCode: "sindh" },
  { code: "shaheed-benazirabad", name: "Shaheed Benazirabad", provinceCode: "sindh" },
  { code: "shikarpur", name: "Shikarpur", provinceCode: "sindh" },
  { code: "sujawal", name: "Sujawal", provinceCode: "sindh" },
  { code: "sukkur", name: "Sukkur", provinceCode: "sindh" },
  { code: "tando-allahyar", name: "Tando Allahyar", provinceCode: "sindh" },
  { code: "tando-muhammad-khan", name: "Tando Muhammad Khan", provinceCode: "sindh" },
  { code: "tharparkar", name: "Tharparkar", provinceCode: "sindh" },
  { code: "thatta", name: "Thatta", provinceCode: "sindh" },
  { code: "umerkot", name: "Umerkot", provinceCode: "sindh" },
  { code: "abbottabad", name: "Abbottabad", provinceCode: "khyber-pakhtunkhwa" },
  { code: "bajaur", name: "Bajaur", provinceCode: "khyber-pakhtunkhwa" },
  { code: "bannu", name: "Bannu", provinceCode: "khyber-pakhtunkhwa" },
  { code: "batagram", name: "Batagram", provinceCode: "khyber-pakhtunkhwa" },
  { code: "buner", name: "Buner", provinceCode: "khyber-pakhtunkhwa" },
  { code: "charsadda", name: "Charsadda", provinceCode: "khyber-pakhtunkhwa" },
  { code: "dera-ismail-khan", name: "Dera Ismail Khan", provinceCode: "khyber-pakhtunkhwa" },
  { code: "hangu", name: "Hangu", provinceCode: "khyber-pakhtunkhwa" },
  { code: "haripur", name: "Haripur", provinceCode: "khyber-pakhtunkhwa" },
  { code: "karak", name: "Karak", provinceCode: "khyber-pakhtunkhwa" },
  { code: "khyber", name: "Khyber", provinceCode: "khyber-pakhtunkhwa" },
  { code: "kohat", name: "Kohat", provinceCode: "khyber-pakhtunkhwa" },
  { code: "kolai-palas", name: "Kolai-Palas", provinceCode: "khyber-pakhtunkhwa" },
  { code: "kurram", name: "Kurram", provinceCode: "khyber-pakhtunkhwa" },
  { code: "lakki-marwat", name: "Lakki Marwat", provinceCode: "khyber-pakhtunkhwa" },
  { code: "lower-dir", name: "Lower Dir", provinceCode: "khyber-pakhtunkhwa" },
  { code: "lower-kohistan", name: "Lower Kohistan", provinceCode: "khyber-pakhtunkhwa" },
  {
    code: "lower-south-waziristan",
    name: "Lower South Waziristan",
    provinceCode: "khyber-pakhtunkhwa",
  },
  { code: "malakand", name: "Malakand", provinceCode: "khyber-pakhtunkhwa" },
  { code: "mansehra", name: "Mansehra", provinceCode: "khyber-pakhtunkhwa" },
  { code: "mardan", name: "Mardan", provinceCode: "khyber-pakhtunkhwa" },
  { code: "mohmand", name: "Mohmand", provinceCode: "khyber-pakhtunkhwa" },
  { code: "north-waziristan", name: "North Waziristan", provinceCode: "khyber-pakhtunkhwa" },
  { code: "nowshera", name: "Nowshera", provinceCode: "khyber-pakhtunkhwa" },
  { code: "orakzai", name: "Orakzai", provinceCode: "khyber-pakhtunkhwa" },
  { code: "peshawar", name: "Peshawar", provinceCode: "khyber-pakhtunkhwa" },
  { code: "shangla", name: "Shangla", provinceCode: "khyber-pakhtunkhwa" },
  { code: "swabi", name: "Swabi", provinceCode: "khyber-pakhtunkhwa" },
  { code: "swat", name: "Swat", provinceCode: "khyber-pakhtunkhwa" },
  { code: "tank", name: "Tank", provinceCode: "khyber-pakhtunkhwa" },
  { code: "torghar", name: "Torghar", provinceCode: "khyber-pakhtunkhwa" },
  { code: "upper-chitral", name: "Upper Chitral", provinceCode: "khyber-pakhtunkhwa" },
  { code: "lower-chitral", name: "Lower Chitral", provinceCode: "khyber-pakhtunkhwa" },
  { code: "upper-dir", name: "Upper Dir", provinceCode: "khyber-pakhtunkhwa" },
  { code: "upper-kohistan", name: "Upper Kohistan", provinceCode: "khyber-pakhtunkhwa" },
  {
    code: "upper-south-waziristan",
    name: "Upper South Waziristan",
    provinceCode: "khyber-pakhtunkhwa",
  },
  { code: "awaran", name: "Awaran", provinceCode: "balochistan" },
  { code: "barkhan", name: "Barkhan", provinceCode: "balochistan" },
  { code: "chagai", name: "Chagai", provinceCode: "balochistan" },
  { code: "chaman", name: "Chaman", provinceCode: "balochistan" },
  { code: "dera-bugti", name: "Dera Bugti", provinceCode: "balochistan" },
  { code: "duki", name: "Duki", provinceCode: "balochistan" },
  { code: "gwadar", name: "Gwadar", provinceCode: "balochistan" },
  { code: "harnai", name: "Harnai", provinceCode: "balochistan" },
  { code: "hub", name: "Hub", provinceCode: "balochistan" },
  { code: "jafarabad", name: "Jafarabad", provinceCode: "balochistan" },
  { code: "jhal-magsi", name: "Jhal Magsi", provinceCode: "balochistan" },
  { code: "kachhi", name: "Kachhi", provinceCode: "balochistan" },
  { code: "kalat", name: "Kalat", provinceCode: "balochistan" },
  { code: "kech", name: "Kech", provinceCode: "balochistan" },
  { code: "kharan", name: "Kharan", provinceCode: "balochistan" },
  { code: "khuzdar", name: "Khuzdar", provinceCode: "balochistan" },
  { code: "kohlu", name: "Kohlu", provinceCode: "balochistan" },
  { code: "lasbela", name: "Lasbela", provinceCode: "balochistan" },
  { code: "loralai", name: "Loralai", provinceCode: "balochistan" },
  { code: "mastung", name: "Mastung", provinceCode: "balochistan" },
  { code: "musakhel", name: "Musakhel", provinceCode: "balochistan" },
  { code: "nasirabad", name: "Nasirabad", provinceCode: "balochistan" },
  { code: "nushki", name: "Nushki", provinceCode: "balochistan" },
  { code: "panjgur", name: "Panjgur", provinceCode: "balochistan" },
  { code: "pishin", name: "Pishin", provinceCode: "balochistan" },
  { code: "quetta", name: "Quetta", provinceCode: "balochistan" },
  { code: "qila-abdullah", name: "Qila Abdullah", provinceCode: "balochistan" },
  { code: "qila-saifullah", name: "Qila Saifullah", provinceCode: "balochistan" },
  { code: "sherani", name: "Sherani", provinceCode: "balochistan" },
  { code: "sibi", name: "Sibi", provinceCode: "balochistan" },
  { code: "sohbatpur", name: "Sohbatpur", provinceCode: "balochistan" },
  { code: "surab", name: "Surab", provinceCode: "balochistan" },
  { code: "lehri", name: "Lehri", provinceCode: "balochistan" },
  { code: "shaheed-sikandarabad", name: "Shaheed Sikandarabad", provinceCode: "balochistan" },
  { code: "usta-muhammad", name: "Usta Muhammad", provinceCode: "balochistan" },
  { code: "washuk", name: "Washuk", provinceCode: "balochistan" },
  { code: "zhob", name: "Zhob", provinceCode: "balochistan" },
  { code: "ziarat", name: "Ziarat", provinceCode: "balochistan" },
  {
    code: "islamabad-capital-territory",
    name: "Islamabad Capital Territory",
    provinceCode: "islamabad",
  },
  { code: "bagh", name: "Bagh", provinceCode: "ajk" },
  { code: "bhimber", name: "Bhimber", provinceCode: "ajk" },
  { code: "hattian-bala", name: "Hattian Bala", provinceCode: "ajk" },
  { code: "haveli", name: "Haveli", provinceCode: "ajk" },
  { code: "kotli", name: "Kotli", provinceCode: "ajk" },
  { code: "mirpur", name: "Mirpur", provinceCode: "ajk" },
  { code: "muzaffarabad", name: "Muzaffarabad", provinceCode: "ajk" },
  { code: "neelum", name: "Neelum", provinceCode: "ajk" },
  { code: "poonch", name: "Poonch", provinceCode: "ajk" },
  { code: "sudhanoti", name: "Sudhanoti", provinceCode: "ajk" },
  { code: "astore", name: "Astore", provinceCode: "gilgit-baltistan" },
  { code: "diamer", name: "Diamer", provinceCode: "gilgit-baltistan" },
  { code: "ghanche", name: "Ghanche", provinceCode: "gilgit-baltistan" },
  { code: "ghizer", name: "Ghizer", provinceCode: "gilgit-baltistan" },
  { code: "gilgit", name: "Gilgit", provinceCode: "gilgit-baltistan" },
  { code: "gojal-hunza", name: "Gojal Hunza", provinceCode: "gilgit-baltistan" },
  { code: "kharmang", name: "Kharmang", provinceCode: "gilgit-baltistan" },
  { code: "nagar", name: "Nagar", provinceCode: "gilgit-baltistan" },
  { code: "roundu", name: "Roundu", provinceCode: "gilgit-baltistan" },
  { code: "shigar", name: "Shigar", provinceCode: "gilgit-baltistan" },
  { code: "skardu", name: "Skardu", provinceCode: "gilgit-baltistan" },
  { code: "tangir", name: "Tangir", provinceCode: "gilgit-baltistan" },
  { code: "darel", name: "Darel", provinceCode: "gilgit-baltistan" },
  { code: "gupis-yasin", name: "Gupis-Yasin", provinceCode: "gilgit-baltistan" },
] as const satisfies readonly District[];

export type DistrictCode = (typeof DISTRICTS)[number]["code"];

const DISTRICTS_BY_CODE: ReadonlyMap<string, District> = new Map(
  DISTRICTS.map((district) => [district.code, district]),
);

export function getDistrict(code: string): District | undefined {
  return DISTRICTS_BY_CODE.get(code);
}

const PROVINCES_BY_CODE: ReadonlyMap<string, Province> = new Map(
  PROVINCES.map((province) => [province.code, province]),
);

export function getProvince(code: string): Province | undefined {
  return PROVINCES_BY_CODE.get(code);
}

export function districtsInProvince(provinceCode: string): District[] {
  return DISTRICTS.filter((district) => district.provinceCode === provinceCode);
}
