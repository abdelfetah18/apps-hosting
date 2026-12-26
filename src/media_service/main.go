package main

import (
	"context"
	"net"
	"net/http"
	"os"

	"apps-hosting.com/logging"
	"apps-hosting.com/mediaservice/internal/core"
	"apps-hosting.com/mediaservice/internal/handlers"
	"apps-hosting.com/mediaservice/internal/storage"
	"apps-hosting.com/mediaservice/internal/tracer"
	"apps-hosting.com/mediaservice/proto/media_service_pb"

	"github.com/gorilla/mux"
	"go.opentelemetry.io/contrib/instrumentation/google.golang.org/grpc/otelgrpc"
	"google.golang.org/grpc"
)

func main() {
	serviceName := os.Getenv("SERVICE_NAME")
	logger := logging.NewServiceLogger(logging.ServiceMedia)

	logger.LogInfoF("Service '%s' is starting", serviceName)

	ctx := context.Background()
	shutdown := tracer.SetupTracer(ctx, serviceName)
	defer shutdown(ctx)

	// gRPC server
	grpcServer := grpc.NewServer(
		grpc.StatsHandler(otelgrpc.NewServerHandler()),
	)

	mediaServiceServer := core.NewMediaServiceServer()
	media_service_pb.RegisterMediaServiceServer(
		grpcServer,
		mediaServiceServer,
	)

	grpcPort := os.Getenv("GRPC_PORT")
	if grpcPort == "" {
		grpcPort = "8080"
	}

	lis, err := net.Listen("tcp", ":"+grpcPort)
	if err != nil {
		logger.LogErrorF("failed to listen: %v", err)
		return
	}

	minioStorage := storage.NewMinioStorage(false)
	mediaHandler := handlers.NewMediaHandler(logger, minioStorage)

	router := mux.NewRouter()

	router.HandleFunc("/health", func(w http.ResponseWriter, r *http.Request) {
		w.WriteHeader(http.StatusOK)
		w.Write([]byte("OK"))
	}).Methods(http.MethodGet)

	router.HandleFunc("/public", mediaHandler.GetPublicAssetByIdHandler).Methods(http.MethodGet)
	router.HandleFunc("/upload", mediaHandler.UploadHandler).Methods(http.MethodPost)

	httpPort := os.Getenv("HTTP_PORT")
	if httpPort == "" {
		httpPort = "8081"
	}

	httpServer := &http.Server{
		Addr:    ":" + httpPort,
		Handler: router,
	}

	// Start gRPC server
	go func() {
		logger.LogInfoF("gRPC server listening on :%s", grpcPort)

		if err := grpcServer.Serve(lis); err != nil {
			logger.LogErrorF("gRPC server error: %v", err)
		}
	}()

	// Start HTTP server
	logger.LogInfoF("HTTP server listening on :%s", httpPort)

	if err := httpServer.ListenAndServe(); err != nil &&
		err != http.ErrServerClosed {
		logger.LogErrorF("HTTP server error: %v", err)
	}
}
