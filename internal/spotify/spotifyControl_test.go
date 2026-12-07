package spotify

import (
	"encoding/json"
	"io"
	"net/http"
	"strings"
	"testing"

	spotifyAPI "github.com/zmb3/spotify/v2"
)

func TestPlaylistPlaybackRoundTrip(t *testing.T) {
	requests := []struct {
		method, path, query, response string
	}{
		{http.MethodGet, "/v1/me/player", "", `{
			"progress_ms": 23000,
			"shuffle_state": true,
			"context": {"type": "playlist", "uri": "spotify:playlist:playlist-id"},
			"item": {
				"id": "track-id", "uri": "spotify:track:track-id",
				"name": "Track", "duration_ms": 180000,
				"album": {"images": [{"url": "large"}, {"url": "medium"}]}
			}
		}`},
		{http.MethodGet, "/v1/playlists/playlist-id/tracks", "fields=total%2Climit%2Citems%28track%28id%29%29&limit=50&offset=0",
			`{"total":51,"items":[{"track":{"id":"other-track"}}]}`},
		{http.MethodGet, "/v1/playlists/playlist-id/tracks", "fields=total%2Climit%2Citems%28track%28id%29%29&limit=50&offset=50",
			`{"total":51,"items":[{"track":{"id":"track-id"}}]}`},
		{http.MethodGet, "/v1/playlists/playlist-id", "fields=name", `{"name":"Playlist"}`},
		{http.MethodPut, "/v1/me/player/shuffle", "state=true", ""},
		{http.MethodPut, "/v1/me/player/play", "device_id=device-id", ""},
	}

	remaining := requests
	client := spotifyAPI.New(&http.Client{Transport: roundTripperFunc(func(r *http.Request) (*http.Response, error) {
		if len(remaining) == 0 {
			t.Fatalf("unexpected request: %s %s", r.Method, r.URL)
		}
		want := remaining[0]
		remaining = remaining[1:]
		if r.Method != want.method || r.URL.Path != want.path || r.URL.RawQuery != want.query {
			t.Fatalf("request = %s %s, want %s %s?%s", r.Method, r.URL.RequestURI(), want.method, want.path, want.query)
		}

		status := http.StatusOK
		if r.Method == http.MethodPut {
			status = http.StatusNoContent
		}
		if r.URL.Path == "/v1/me/player/play" {
			var playback struct {
				ContextURI string `json:"context_uri"`
				Offset     struct {
					URI string `json:"uri"`
				} `json:"offset"`
				Position int `json:"position_ms"`
			}
			if err := json.NewDecoder(r.Body).Decode(&playback); err != nil {
				t.Fatal(err)
			}
			if playback.ContextURI != "spotify:playlist:playlist-id" ||
				playback.Offset.URI != "spotify:track:track-id" || playback.Position != 13000 {
				t.Fatalf("unexpected playback options: %+v", playback)
			}
		}
		return &http.Response{StatusCode: status, Body: io.NopCloser(strings.NewReader(want.response))}, nil
	})})

	state, err := CurrentPlayerState(t.Context(), client)
	if err != nil {
		t.Fatal(err)
	}
	if state.PlaylistName != "Playlist" || state.TrackIndex != 51 || state.TotalTracks != 51 ||
		state.Progress != 23000 || state.Duration != 180000 {
		t.Fatalf("unexpected saved player state: %+v", state)
	}
	if err := RestorePlayerState(t.Context(), client, state, "device-id"); err != nil {
		t.Fatal(err)
	}
	if len(remaining) != 0 {
		t.Fatalf("%d Spotify requests were skipped", len(remaining))
	}
}

type roundTripperFunc func(*http.Request) (*http.Response, error)

func (f roundTripperFunc) RoundTrip(r *http.Request) (*http.Response, error) {
	return f(r)
}
