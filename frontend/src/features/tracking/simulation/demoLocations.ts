/**
 * RentHub — Centralized Demo Locations Configuration
 * Verified coordinate anchors for Dhaka, Bangladesh
 */

export interface LocationAnchor {
  id: string;
  name: string;
  area: string;
  city: string;
  lat: number;
  lng: number;
  description?: string;
}

export const DHAKA_CENTER = {
  lat: 23.8103,
  lng: 90.4125,
  zoom: 12,
  city: "Dhaka",
  country: "Bangladesh",
};

export const DEMO_LOCATIONS: Record<string, LocationAnchor> = {
  BANANI: {
    id: "banani",
    name: "Banani Commercial Area",
    area: "Banani",
    city: "Dhaka",
    lat: 23.7937,
    lng: 90.4066,
    description: "Road 11, Kemal Ataturk Avenue Corridor",
  },
  GULSHAN_1: {
    id: "gulshan_1",
    name: "Gulshan 1 Circle",
    area: "Gulshan 1",
    city: "Dhaka",
    lat: 23.7806,
    lng: 90.4168,
    description: "South Avenue & Police Plaza zone",
  },
  GULSHAN_2: {
    id: "gulshan_2",
    name: "Gulshan 2 Circle",
    area: "Gulshan 2",
    city: "Dhaka",
    lat: 23.7925,
    lng: 90.4078,
    description: "Diplomatic zone & Madani Avenue",
  },
  MOHAKHALI: {
    id: "mohakhali",
    name: "Mohakhali Flyover Corridor",
    area: "Mohakhali",
    city: "Dhaka",
    lat: 23.7773,
    lng: 90.3960,
    description: "Wireless gate and flyover transit zone",
  },
  DHANMONDI: {
    id: "dhanmondi",
    name: "Dhanmondi Road 27",
    area: "Dhanmondi",
    city: "Dhaka",
    lat: 23.7461,
    lng: 90.3742,
    description: "Satmasjid Road, Shimanto Square area",
  },
  MOHAMMADPUR: {
    id: "mohammadpur",
    name: "Mohammadpur Town Hall",
    area: "Mohammadpur",
    city: "Dhaka",
    lat: 23.7650,
    lng: 90.3580,
    description: "Ring Road & Asad Avenue connector",
  },
  MIRPUR_10: {
    id: "mirpur_10",
    name: "Mirpur 10 Roundabout",
    area: "Mirpur",
    city: "Dhaka",
    lat: 23.8067,
    lng: 90.3686,
    description: "Metro Rail transit node and commercial avenue",
  },
  UTTARA: {
    id: "uttara",
    name: "Uttara Sector 7 / Jasimuddin",
    area: "Uttara",
    city: "Dhaka",
    lat: 23.8759,
    lng: 90.3795,
    description: "Dhaka-Mymensingh Highway corridor",
  },
  DHAKA_AIRPORT: {
    id: "dhaka_airport",
    name: "Hazrat Shahjalal International Airport",
    area: "Kurmitola",
    city: "Dhaka",
    lat: 23.8433,
    lng: 90.3978,
    description: "Airport Expressway Terminal",
  },
  TEJGAON: {
    id: "tejgaon",
    name: "Tejgaon Industrial Area",
    area: "Tejgaon",
    city: "Dhaka",
    lat: 23.7598,
    lng: 90.3905,
    description: "Shaheed Tajuddin Ahmed Sarani",
  },
  HATIRJHEEL: {
    id: "hatirjheel",
    name: "Hatirjheel Lakefront Expressway",
    area: "Hatirjheel",
    city: "Dhaka",
    lat: 23.7745,
    lng: 90.4150,
    description: "Amphitheater & lake overlook ring road",
  },
  KURIL: {
    id: "kuril",
    name: "Kuril Interchange Flyover",
    area: "Kuril",
    city: "Dhaka",
    lat: 23.8152,
    lng: 90.4201,
    description: "300 Feet Purbachal Express link",
  },
};
