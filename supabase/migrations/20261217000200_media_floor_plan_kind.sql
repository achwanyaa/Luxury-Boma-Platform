-- Floor plans are shown with the photos on the portal (Tete, 17 Dec 2026).
-- They are images in the public property-media bucket, uploaded like photos.
alter type public.media_kind add value if not exists 'floor_plan';
