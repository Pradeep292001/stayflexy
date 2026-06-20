variable "aws_region" {
  description = "Target AWS region for deploying Smartflexi cloud infrastructure"
  type        = string
  default     = "us-east-1"
}

variable "environment" {
  description = "Target deployment environment (staging, production)"
  type        = string
  default     = "production"
}

variable "project_name" {
  description = "Prefix for all named infrastructure resources"
  type        = string
  default     = "smartflexi"
}

variable "vpc_cidr" {
  description = "VPC classless inter-domain routing block definition"
  type        = string
  default     = "10.0.0.0/16"
}

variable "availability_zones" {
  description = "List of target availability zones in the region"
  type        = list(string)
  default     = ["us-east-1a", "us-east-1b", "us-east-1c"]
}

variable "eks_node_instance_types" {
  description = "EKS node group EC2 instance types"
  type        = list(string)
  default     = ["m5.large"]
}

variable "rds_instance_class" {
  description = "RDS DB instance class"
  type        = string
  default     = "db.r5.xlarge"
}

variable "elasticache_node_type" {
  description = "ElastiCache Redis node type"
  type        = string
  default     = "cache.r5.large"
}

variable "kafka_instance_type" {
  description = "MSK Kafka broker instance type"
  type        = string
  default     = "kafka.m5.large"
}
