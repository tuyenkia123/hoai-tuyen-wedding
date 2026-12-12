{
  "rewrites": [
    {
      "source": "/api/wishes/:id",
      "destination": "/api/wedding?collection=wishes&id=:id"
    },
    {
      "source": "/api/rsvps/:id",
      "destination": "/api/wedding?collection=rsvps&id=:id"
    },
    {
      "source": "/api/wishes",
      "destination": "/api/wedding?collection=wishes"
    },
    {
      "source": "/api/rsvps",
      "destination": "/api/wedding?collection=rsvps"
    }
  ]
}