export interface LocationValue {
  name: string;
  address: string;
  lat: number;
  lng: number;
}

export interface PhotonFeature {
  geometry: { coordinates: [number, number] };
  properties: {
    name?: string;
    street?: string;
    housenumber?: string;
    postcode?: string;
    city?: string;
    district?: string;
    state?: string;
    country?: string;
    osm_value?: string;
  };
}

export interface PhotonResponse {
  features: PhotonFeature[];
}

export interface LocationSuggestion extends LocationValue {
  id: string;
}
