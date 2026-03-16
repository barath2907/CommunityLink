import {
  GoogleMap,
  Marker,
  useJsApiLoader
} from "@react-google-maps/api"

import { useEffect, useState, useMemo } from "react"
import { supabase } from "../../lib/supabase"

const libraries: ("places" | "geometry")[] = ["places", "geometry"];

const customerLocation = {
  lat: 13.0827,
  lng: 80.2707
}

export default function LiveProviderMap() {
  // @ts-ignore
  const apiKey = import.meta.env?.VITE_GOOGLE_MAPS_API_KEY || "";

  const { isLoaded } = useJsApiLoader({
    id: 'google-map-script',
    googleMapsApiKey: apiKey,
    libraries
  })

  const [providerLocation, setProviderLocation] = useState(customerLocation)

  const [path, setPath] = useState([
    customerLocation,
    customerLocation
  ])

  // Memoize path for stability
  const memoPath = useMemo(() => path, [path]);


  useEffect(() => {

    const channel = supabase
      .channel("provider-location")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "provider_locations"
        },
        (payload: any) => {
          const newLat = Number(payload.new.lat);
          const newLng = Number(payload.new.lng);

          if (isNaN(newLat) || isNaN(newLng)) return;

          const newLocation = {
            lat: newLat,
            lng: newLng
          }

          animateMarker(providerLocation, newLocation)

          setPath([
            customerLocation,
            newLocation
          ])
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }

  }, [providerLocation])



  function animateMarker(start:any,end:any){

    let lat = start.lat
    let lng = start.lng

    const steps = 50

    const latStep = (end.lat - start.lat)/steps
    const lngStep = (end.lng - start.lng)/steps

    let count = 0

    const interval = setInterval(()=>{

      lat += latStep
      lng += lngStep

      setProviderLocation(prev => ({
        lat: prev.lat + latStep,
        lng: prev.lng + lngStep
      }))

      count++

      if(count >= steps){
        clearInterval(interval)
      }

    }, 60) // Throttled from 30ms to 60ms for stability

  }



  if(!isLoaded) return <div>Loading Map...</div>

  return(

    <GoogleMap
      zoom={14}
      center={customerLocation}
      mapContainerStyle={{
        width:"100%",
        height:"500px"
      }}
    >

      {/* Markers Only for Stability */}
      <Marker
        position={customerLocation}
        label="Customer"
      />

      <Marker
        position={providerLocation}
        icon={window.google?.maps?.SymbolPath ? {
          path: window.google.maps.SymbolPath.CIRCLE,
          scale: 7,
          fillColor: '#3B82F6',
          fillOpacity: 1,
          strokeWeight: 2,
          strokeColor: '#FFFFFF',
        } : "https://maps.google.com/mapfiles/kml/shapes/cabs.png"}
      />

    </GoogleMap>

  )

}