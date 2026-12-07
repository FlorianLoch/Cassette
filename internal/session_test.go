package internal

import (
	"bytes"
	"encoding/base64"
	"encoding/gob"
	"testing"

	"github.com/florianloch/cassette/internal/constants"
	"golang.org/x/oauth2"
)

func TestDecodeLegacySpotifySession(t *testing.T) {
	// Gob-encoded session values produced with github.com/zmb3/spotify v1.3.0.
	const fixture = `
DX8EAQL/gAABEAEQAAD/rv+AAAI9Z2l0aHViLmNvbS9mbG9yaWFubG9jaC9jYXNzZXR0ZS9pbnRl
cm5hbC9jb25zdGFudHMuc2Vzc2lvbktleQQCADQUKnNwb3RpZnkuUHJpdmF0ZVVzZXL/gQMBAQtQ
cml2YXRlVXNlcgH/ggABBQEEVXNlcgH/hAABB0NvdW50cnkBDAABBUVtYWlsAQwAAQdQcm9kdWN0
AQwAAQlCaXJ0aGRhdGUBDAAAAGv/gwMBAQRVc2VyAf+EAAEHAQtEaXNwbGF5TmFtZQEMAAEMRXh0
ZXJuYWxVUkxzAf+GAAEJRm9sbG93ZXJzAf+IAAEIRW5kcG9pbnQBDAABAklEAQwAAQZJbWFnZXMB
/4wAAQNVUkkBDAAAACH/hQQBARFtYXBbc3RyaW5nXXN0cmluZwH/hgABDAEMAAAu/4cDAQEJRm9s
bG93ZXJzAf+IAAECAQVDb3VudAEGAAEIRW5kcG9pbnQBDAAAAB7/iwIBAQ9bXXNwb3RpZnkuSW1h
Z2UB/4wAAf+KAAAw/4kDAQEFSW1hZ2UB/4oAAQMBBkhlaWdodAEEAAEFV2lkdGgBBAABA1VSTAEM
AAAA/8H/ghIBAwACC2xlZ2FjeS11c2VyAAA9Z2l0aHViLmNvbS9mbG9yaWFubG9jaC9jYXNzZXR0
ZS9pbnRlcm5hbC9jb25zdGFudHMuc2Vzc2lvbktleQQCADYNKm9hdXRoMi5Ub2tlbv+NAwEBBVRv
a2VuAf+OAAEFAQtBY2Nlc3NUb2tlbgEMAAEJVG9rZW5UeXBlAQwAAQxSZWZyZXNoVG9rZW4BDAAB
BkV4cGlyeQH/kAABCUV4cGlyZXNJbgEEAAAAEP+PBQEBBFRpbWUB/5AAAAAe/44bAQp0ZXN0LXRv
a2VuAgx0ZXN0LXJlZnJlc2gA
`
	data, err := base64.StdEncoding.DecodeString(fixture)
	if err != nil {
		t.Fatal(err)
	}

	var values map[any]any
	if err := gob.NewDecoder(bytes.NewReader(data)).Decode(&values); err != nil {
		t.Fatal(err)
	}
	user, ok := values[constants.SessionKeyUser].(*sessionSpotifyUser)
	if !ok || user.User.ID != "legacy-user" {
		t.Fatalf("unexpected cached Spotify user: %#v", values[constants.SessionKeyUser])
	}
	token, ok := values[constants.SessionKeySpotifyToken].(*oauth2.Token)
	if !ok || token.AccessToken != "test-token" || token.RefreshToken != "test-refresh" {
		t.Fatal("unexpected Spotify token")
	}
}
