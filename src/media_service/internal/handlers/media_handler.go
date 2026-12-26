package handlers

import (
	"fmt"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"time"

	"apps-hosting.com/mediaservice/internal/storage"
	"apps-hosting.com/messaging"
	"go.opentelemetry.io/otel/attribute"
	"go.opentelemetry.io/otel/trace"

	"apps-hosting.com/logging"
)

type MediaHandler struct {
	Logger  logging.ServiceLogger
	Storage storage.Storage
}

func NewMediaHandler(logger logging.ServiceLogger, storage storage.Storage) MediaHandler {
	return MediaHandler{
		Logger:  logger,
		Storage: storage,
	}
}

func (handler *MediaHandler) GetPublicAssetByIdHandler(w http.ResponseWriter, r *http.Request) {
	span := trace.SpanFromContext(r.Context())
	assetId := r.URL.Query().Get("asset_id")

	span.SetAttributes(
		attribute.String("asset.id", assetId),
	)

	file, err := handler.Storage.GetFile(assetId)
	if err != nil {
		http.Error(w, "Asset not found", http.StatusNotFound)
		return
	}

	defer func() {
		if closer, ok := file.(io.Closer); ok {
			closer.Close()
		}
	}()

	w.WriteHeader(http.StatusOK)

	if _, err := io.Copy(w, file); err != nil {
		span.RecordError(err)
		return
	}
}

func (handler *MediaHandler) UploadHandler(w http.ResponseWriter, r *http.Request) {
	span := trace.SpanFromContext(r.Context())

	// Limit uploads to 10 MB.
	r.Body = http.MaxBytesReader(w, r.Body, 10<<20)

	if err := r.ParseMultipartForm(10 << 20); err != nil {
		messaging.WriteError(
			w,
			http.StatusBadRequest,
			"Invalid upload request",
		)
		return
	}

	file, header, err := r.FormFile("file")
	if err != nil {
		messaging.WriteError(
			w,
			http.StatusBadRequest,
			"Missing or invalid file",
		)
		return
	}
	defer file.Close()

	objectName := fmt.Sprintf(
		"%d%s",
		time.Now().UnixNano(),
		filepath.Ext(header.Filename),
	)

	span.SetAttributes(
		attribute.String("asset.id", objectName),
		attribute.String("asset.filename", filepath.Base(header.Filename)),
		attribute.Int64("asset.size", header.Size),
	)

	tempFile, err := os.CreateTemp("", "media-upload-*")
	if err != nil {
		span.RecordError(err)

		messaging.WriteError(
			w,
			http.StatusInternalServerError,
			"Failed to prepare upload",
		)
		return
	}

	tempPath := tempFile.Name()
	defer os.Remove(tempPath)

	if _, err := io.Copy(tempFile, file); err != nil {
		tempFile.Close()
		span.RecordError(err)

		messaging.WriteError(
			w,
			http.StatusInternalServerError,
			"Failed to read uploaded file",
		)
		return
	}

	if err := tempFile.Close(); err != nil {
		span.RecordError(err)

		messaging.WriteError(
			w,
			http.StatusInternalServerError,
			"Failed to prepare uploaded file",
		)
		return
	}

	if err := handler.Storage.PutFile(objectName, tempPath); err != nil {
		handler.Logger.LogError("Failed to upload file to storage")
		handler.Logger.LogError(err.Error())

		span.RecordError(err)

		messaging.WriteError(
			w,
			http.StatusInternalServerError,
			"Failed to upload file",
		)
		return
	}

	messaging.WriteSuccess(
		w,
		"File uploaded successfully",
		map[string]string{
			"key": objectName,
		},
	)
}
