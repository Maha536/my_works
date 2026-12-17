import { villagePublic } from "@/lib/village-data";

/** Public contact paths — extend when panchayat / committee details are verified. */
export const villageContact = {
  villageName: villagePublic.nameEn,
  pincode: villagePublic.pincode,
  mandal: villagePublic.mandal,
  district: villagePublic.district,
  instagram: {
    label: "@peddireddy_palli",
    href: "https://www.instagram.com/peddireddy_palli/",
  },
  email: process.env.CONTACT_EMAIL?.trim() || "manapeddireddypalli@gmail.com",
  enquiryNote:
    "For Sankranthi Sambaralu, registrations, and village updates, email us or message @peddireddy_palli on Instagram.",
  emergency: villagePublic.emergency,
};